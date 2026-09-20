import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  NotFoundException,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { JobDescriptionService } from './job-description.service';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';
import { UpdateJobDescriptionDto } from './dto/update-job-description.dto';
import { JobDescriptionResponseDto } from './dto/job-description-response.dto';

@Controller('job-descriptions')
export class JobDescriptionController {
  constructor(private readonly jobDescriptionService: JobDescriptionService) {}

  @Post()
  async create(
    @Body() dto: CreateJobDescriptionDto,
  ): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.create(dto);
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.createdAt,
    );
  }

  @Get()
  async findAll(): Promise<JobDescriptionResponseDto[]> {
    const jds = await this.jobDescriptionService.findAll();
    return jds.map(
      (jd) =>
        new JobDescriptionResponseDto(
          jd.id,
          jd.title,
          jd.rawText,
          jd.createdAt,
        ),
    );
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.findOne(id);
    if (!jd) {
      throw new NotFoundException('Job description not found');
    }
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.createdAt,
    );
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateJobDescriptionDto,
  ): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.update(id, dto);
    return new JobDescriptionResponseDto(
      jd.id,
      jd.title,
      jd.rawText,
      jd.createdAt,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.jobDescriptionService.remove(id);
  }
}
