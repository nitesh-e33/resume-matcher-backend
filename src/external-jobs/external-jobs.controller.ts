import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ExternalJobsService } from './external-jobs.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('external-jobs')
@UseGuards(JwtAuthGuard)
export class ExternalJobsController {
  constructor(private readonly externalJobsService: ExternalJobsService) {}

  @Get()
  async search(
    @Query('query') query?: string,
    @Query('location') location?: string,
    @Query('remoteOnly') remoteOnly?: string,
    @Query('page') page?: string,
  ) {
    return this.externalJobsService.searchJobs({
      query,
      location,
      remoteOnly: remoteOnly === 'true',
      page: page ? parseInt(page, 10) : 1,
    });
  }
}
