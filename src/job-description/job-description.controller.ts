import { Controller, Post, Body } from '@nestjs/common';
import { JobDescriptionService } from './job-description.service';
import { CreateJobDescriptionDto } from './dto/create-job-description.dto';

@Controller('job-descriptions')
export class JobDescriptionController {
  constructor(private readonly jobDescriptionService: JobDescriptionService) {}

  @Post()
  async create(@Body() dto: CreateJobDescriptionDto) {
    const jobDescription = await this.jobDescriptionService.create(dto);
    return {
      id: jobDescription.id,
      title: jobDescription.title,
    };
  }
}
