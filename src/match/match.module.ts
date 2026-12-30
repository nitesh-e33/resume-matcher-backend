import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MatchResult } from './entities/match-result.entity';
import { MatchService } from './match.service';
import { MatchController } from './match.controller';
import { PublicMatchController } from './public-match.controller';
import { ResumeModule } from '../resume/resume.module';
import { JobDescriptionModule } from '../job-description/job-description.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MatchResult]),
    ResumeModule,
    JobDescriptionModule,
    AiModule,
  ],
  controllers: [MatchController, PublicMatchController],
  providers: [MatchService],
  exports: [MatchService],
})
export class MatchModule {}
