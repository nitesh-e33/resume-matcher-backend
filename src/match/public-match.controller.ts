import {
  Controller,
  Post,
  Body,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsUUID } from 'class-validator';
import { MatchService } from './match.service';
import { UploadedFileType } from '../common/interfaces/uploaded-file.interface';

class PublicPreviewMatchDto {
  @IsUUID()
  jobDescriptionId: string;
}

@Controller('public/match')
export class PublicMatchController {
  constructor(private readonly matchService: MatchService) {}

  @Post('preview')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 4.5 * 1024 * 1024 },
    }),
  )
  async previewMatch(
    @UploadedFile() file: UploadedFileType,
    @Body() dto: PublicPreviewMatchDto,
  ) {
    if (!file) {
      throw new BadRequestException('Please upload a PDF resume');
    }
    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF files are allowed');
    }
    return this.matchService.previewPublicMatch(
      file.buffer,
      dto.jobDescriptionId,
    );
  }
}
