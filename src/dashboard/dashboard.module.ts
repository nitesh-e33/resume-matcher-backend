import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { Resume } from '../resume/entities/resume.entity';
import { MatchResult } from '../match/entities/match-result.entity';
import { Application } from '../application/entities/application.entity';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobDescription, Resume, MatchResult, Application]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
