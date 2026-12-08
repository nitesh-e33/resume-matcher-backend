import { Module } from '@nestjs/common';
import { ExternalJobsService } from './external-jobs.service';
import { ExternalJobsController } from './external-jobs.controller';

@Module({
  controllers: [ExternalJobsController],
  providers: [ExternalJobsService],
})
export class ExternalJobsModule {}
