import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobDescriptionModule } from './job-description/job-description.module';
import { ResumeModule } from './resume/resume.module';
import { MatchModule } from './match/match.module';
import { AiModule } from './ai/ai.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ApplicationModule } from './application/application.module';
import { NotificationModule } from './notification/notification.module';
import { ExternalJobsModule } from './external-jobs/external-jobs.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST ?? 'localhost',
      port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
      username: process.env.DATABASE_USER,
      password: process.env.DATABASE_PASSWORD,
      database: process.env.DATABASE_NAME,
      autoLoadEntities: true,
      synchronize: false,
      migrations: ['dist/migrations/*.js'],
    }),
    JobDescriptionModule,
    ResumeModule,
    MatchModule,
    AiModule,
    DashboardModule,
    UserModule,
    AuthModule,
    ApplicationModule,
    NotificationModule,
    ExternalJobsModule,
  ],
})
export class AppModule {}
