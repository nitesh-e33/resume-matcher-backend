import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  UseGuards,
  HttpCode,
  HttpStatus,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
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
import { ResumeSource } from './entities/resume.entity';
import { AskResumeDto } from './dto/ask-resume.dto';

@Controller('resumes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('upload')
  @Roles(UserRole.CANDIDATE)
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
    const resume = await this.resumeService.create(
      file.originalname,
      extractedText,
      savedFilename,
      user.sub,
      ResumeSource.CANDIDATE_SELF,
      file.buffer,
    );

    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      extractedText,
      resume.createdAt,
      resume.updatedAt,
    );
  }

  // Candidate: sirf apne uploaded resumes
  @Get()
  async findAll(@CurrentUser() user: JwtPayload): Promise<ResumeResponseDto[]> {
    const resumes =
      user.role === UserRole.CANDIDATE
        ? await this.resumeService.findAllByUploader(user.sub)
        : await this.resumeService.findAll();

    return resumes.map(
      (r) =>
        new ResumeResponseDto(
          r.id,
          r.originalFilename,
          r.extractedText,
          r.createdAt,
          r.updatedAt,
        ),
    );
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
    // Candidate sirf apna resume dekh sake; Recruiter kisi ka bhi (bulk-match results ke liye)
    if (user.role === UserRole.CANDIDATE && resume.uploadedBy.id !== user.sub) {
      throw new ForbiddenException('You do not own this resume');
    }
    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      resume.extractedText,
      resume.createdAt,
      resume.updatedAt,
    );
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
    if (user.role === UserRole.CANDIDATE && resume.uploadedBy.id !== user.sub) {
      throw new ForbiddenException('You do not own this resume');
    }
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
  @Roles(UserRole.CANDIDATE)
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
  ): Promise<{ answer: string }> {
    const answer = await this.resumeService.askQuestion(id, dto.question);
    return { answer };
  }
}
