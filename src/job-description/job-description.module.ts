import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobDescription } from './entities/job-description.entity';
import { JobDescriptionService } from './job-description.service';
import { JobDescriptionController } from './job-description.controller';

@Module({
  imports: [TypeOrmModule.forFeature([JobDescription])],
  controllers: [JobDescriptionController],
  providers: [JobDescriptionService],
  exports: [JobDescriptionService],
})
export class JobDescriptionModule {}
