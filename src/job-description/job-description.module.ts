import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobDescription } from './entities/job-description.entity';
import { SavedJob } from './entities/saved-job.entity';
import { JobDescriptionService } from './job-description.service';
import { JobDescriptionController } from './job-description.controller';
import { PublicJobDescriptionController } from './public-job-description.controller';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [TypeOrmModule.forFeature([JobDescription, SavedJob]), AiModule],
  controllers: [JobDescriptionController, PublicJobDescriptionController],
  providers: [JobDescriptionService],
  exports: [JobDescriptionService],
})
export class JobDescriptionModule {}
