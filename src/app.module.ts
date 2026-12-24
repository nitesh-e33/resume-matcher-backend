import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as pg from 'pg';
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
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');
        const sslEnv = configService.get<string>('DATABASE_SSL');
        const useSsl =
          sslEnv === 'true' ||
          (sslEnv !== 'false' &&
            Boolean(
              databaseUrl &&
              databaseUrl.includes('sslmode=') &&
              !databaseUrl.includes('sslmode=disable'),
            ));
        const ssl = useSsl ? { rejectUnauthorized: false } : false;

        if (databaseUrl) {
          return {
            type: 'postgres',
            driver: pg,
            url: databaseUrl,
            ssl,
            autoLoadEntities: true,
            synchronize: false,
            migrations: ['dist/migrations/*.js'],
          };
        }

        return {
          type: 'postgres',
          driver: pg,
          host: configService.get<string>('DATABASE_HOST') ?? 'localhost',
          port: parseInt(
            configService.get<string>('DATABASE_PORT') ?? '5432',
            10,
          ),
          username: configService.get<string>('DATABASE_USER'),
          password: configService.get<string>('DATABASE_PASSWORD'),
          database: configService.get<string>('DATABASE_NAME'),
          ssl,
          autoLoadEntities: true,
          synchronize: false,
          migrations: ['dist/migrations/*.js'],
        };
      },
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
