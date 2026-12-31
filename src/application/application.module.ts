import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Application } from './entities/application.entity';
import { JobDescription } from '../job-description/entities/job-description.entity';
import { User } from '../user/entities/user.entity';
import { ApplicationService } from './application.service';
import { ApplicationController } from './application.controller';
import { NotificationModule } from '../notification/notification.module';
import { MatchModule } from '../match/match.module';
import { ResumeModule } from '../resume/resume.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Application, JobDescription, User]),
    NotificationModule,
    MatchModule,
    ResumeModule,
  ],
  controllers: [ApplicationController],
  providers: [ApplicationService],
})
export class ApplicationModule {}
