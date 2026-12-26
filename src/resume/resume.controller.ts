import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  UploadedFiles,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import * as fs from 'fs';
import { ResumeService } from './resume.service';
import { ResumeResponseDto } from './dto/resume-response.dto';
import { UploadedFileType } from '../common/interfaces/uploaded-file.interface';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtPayload } from '../auth/strategies/jwt.strategy';
import { UserRole } from '../user/entities/user.entity';
import { Resume, ResumeSource } from './entities/resume.entity';
import { AskResumeDto } from './dto/ask-resume.dto';

@Controller('resumes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  private toDto(resume: Resume): ResumeResponseDto {
    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      resume.extractedText,
      resume.createdAt,
      resume.updatedAt,
      resume.uploadedBy,
      resume.source,
    );
  }

  private async ensureAccess(resume: Resume, user: JwtPayload): Promise<void> {
    if (user.role === UserRole.CANDIDATE) {
      if (resume.uploadedBy.id !== user.sub) {
        throw new ForbiddenException('You do not own this resume');
      }
      return;
    }

    if (resume.uploadedBy.id === user.sub) {
      return;
    }

    const allowed = await this.resumeService.canRecruiterAccessResume(
      resume.id,
      user.sub,
    );
    if (!allowed) {
      throw new ForbiddenException(
        'You can only access resumes you uploaded or received for your jobs',
      );
    }
  }

  @Post('upload')
  @Roles(UserRole.CANDIDATE, UserRole.RECRUITER)
  @UseInterceptors(FileInterceptor('file'))
  async uploadResume(
    @UploadedFile() file: UploadedFileType,
    @CurrentUser() user: JwtPayload,
  ): Promise<ResumeResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed');
    }

    const extractedText = await this.resumeService.extractText(file.buffer);
    const savedFilename = this.resumeService.generateFilename(
      file.originalname,
    );
    const source =
      user.role === UserRole.RECRUITER
        ? ResumeSource.RECRUITER_SOURCED
        : ResumeSource.CANDIDATE_SELF;

    const resume = await this.resumeService.create(
      file.originalname,
      extractedText,
      savedFilename,
      user.sub,
      source,
      file.buffer,
    );

    return this.toDto(resume);
  }

  @Post('upload-bulk')
  @Roles(UserRole.RECRUITER)
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadResumesBulk(
    @UploadedFiles() files: UploadedFileType[],
    @CurrentUser() user: JwtPayload,
  ): Promise<{
    uploaded: ResumeResponseDto[];
    failed: { filename: string; reason: string }[];
  }> {
    if (!files || files.length === 0) {
      throw new BadRequestException('No files uploaded');
    }

    const uploaded: ResumeResponseDto[] = [];
    const failed: { filename: string; reason: string }[] = [];

    for (const file of files) {
      if (file.mimetype !== 'application/pdf') {
        failed.push({
          filename: file.originalname,
          reason: 'Only PDF files are allowed',
        });
        continue;
      }

      try {
        const extractedText = await this.resumeService.extractText(file.buffer);
        const savedFilename = this.resumeService.generateFilename(
          file.originalname,
        );
        const resume = await this.resumeService.create(
          file.originalname,
          extractedText,
          savedFilename,
          user.sub,
          ResumeSource.RECRUITER_SOURCED,
          file.buffer,
        );
        uploaded.push(this.toDto(resume));
      } catch (err) {
        failed.push({
          filename: file.originalname,
          reason:
            err instanceof Error ? err.message : 'Failed to process PDF file',
        });
      }
    }

    return { uploaded, failed };
  }

  // Candidate: sirf apne uploaded resumes
  // Recruiter: sirf apne uploaded resumes + jin candidates ne uski JD par apply kiya hai
  @Get()
  async findAll(@CurrentUser() user: JwtPayload): Promise<ResumeResponseDto[]> {
    const resumes =
      user.role === UserRole.CANDIDATE
        ? await this.resumeService.findAllByUploader(user.sub)
        : await this.resumeService.findAllForRecruiter(user.sub);

    return resumes.map((r) => this.toDto(r));
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<ResumeResponseDto> {
    const resume = await this.resumeService.findOne(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    await this.ensureAccess(resume, user);
    return this.toDto(resume);
  }

  @Get(':id/file')
  async getFile(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Res() res: Response,
  ): Promise<void> {
    const resume = await this.resumeService.findOneWithFile(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    await this.ensureAccess(resume, user);

    const safeFilename = resume.originalFilename.replace(/["\r\n]/g, '');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
    if (resume.fileData) {
      res.send(resume.fileData);
      return;
    }
    const filePath = this.resumeService.getFilePath(resume.filePath);
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Resume file not found');
    }
    res.sendFile(filePath);
  }

  @Delete(':id')
  @Roles(UserRole.CANDIDATE, UserRole.RECRUITER)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.resumeService.remove(id, user.sub);
  }

  @Post(':id/ask')
  async askQuestion(
    @Param('id') id: string,
    @Body() dto: AskResumeDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<{ answer: string }> {
    const resume = await this.resumeService.findOne(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    await this.ensureAccess(resume, user);
    const answer = await this.resumeService.askQuestion(id, dto.question);
    return { answer };
  }
}
