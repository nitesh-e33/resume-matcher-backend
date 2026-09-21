import {
  Controller,
  Post,
  Get,
  Param,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ResumeService } from './resume.service';
import { ResumeResponseDto } from './dto/resume-response.dto';
import { UploadedFileType } from '../common/interfaces/uploaded-file.interface';

@Controller('resumes')
export class ResumeController {
  constructor(private readonly resumeService: ResumeService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadResume(
    @UploadedFile() file: UploadedFileType,
  ): Promise<ResumeResponseDto> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed');
    }

    const extractedText = await this.resumeService.extractText(file.buffer);
    const savedFilename = this.resumeService.saveFile(
      file.buffer,
      file.originalname,
    );
    const resume = await this.resumeService.create(
      file.originalname,
      extractedText,
      savedFilename,
    );

    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      extractedText,
    );
  }

  @Get()
  async findAll(): Promise<ResumeResponseDto[]> {
    const resumes = await this.resumeService.findAll();
    return resumes.map(
      (r) => new ResumeResponseDto(r.id, r.originalFilename, r.extractedText),
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<ResumeResponseDto> {
    const resume = await this.resumeService.findOne(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      resume.extractedText,
    );
  }

  @Get(':id/file')
  async getFile(@Param('id') id: string, @Res() res: Response): Promise<void> {
    const resume = await this.resumeService.findOne(id);
    if (!resume) {
      throw new NotFoundException('Resume not found');
    }
    const filePath = this.resumeService.getFilePath(resume.filePath);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${resume.originalFilename}"`,
    );
    res.sendFile(filePath);
  }
}
