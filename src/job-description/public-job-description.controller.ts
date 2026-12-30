import {
  Controller,
  Get,
  Param,
  Query,
  NotFoundException,
} from '@nestjs/common';
import { JobDescriptionService } from './job-description.service';
import { JobDescriptionResponseDto } from './dto/job-description-response.dto';

@Controller('public/jobs')
export class PublicJobDescriptionController {
  constructor(private readonly jobDescriptionService: JobDescriptionService) {}

  @Get()
  async findAllOpen(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
    @Query('workMode') workMode?: string,
  ): Promise<{
    items: JobDescriptionResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const result = await this.jobDescriptionService.findPublicPaginated({
      page: page ? parseInt(page, 10) : 1,
      limit: limit ? parseInt(limit, 10) : 9,
      search,
      workMode,
    });

    return {
      ...result,
      items: result.items.map((jd) => new JobDescriptionResponseDto(jd)),
    };
  }

  @Get(':id')
  async findOneOpen(
    @Param('id') id: string,
  ): Promise<JobDescriptionResponseDto> {
    const jd = await this.jobDescriptionService.findOnePublic(id);
    if (!jd) {
      throw new NotFoundException('Open job position not found');
    }
    return new JobDescriptionResponseDto(jd);
  }
}
