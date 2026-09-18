import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ResumeService } from './resume.service';
import { ResumeResponseDto } from './dto/resume-response.dto';
import type { UploadedFileType } from '../common/interfaces/uploaded-file.interface';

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
    const resume = await this.resumeService.create(
      file.originalname,
      extractedText,
    );

    return new ResumeResponseDto(
      resume.id,
      resume.originalFilename,
      extractedText,
    );
  }
}
