import {
  IsDateString,
  IsInt,
  Min,
  Max,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  IsBoolean,
} from 'class-validator';
import type { InterviewMode } from '../entities/application.entity';

export class ScheduleInterviewDto {
  @IsDateString()
  scheduledAt: string;

  @IsInt()
  @Min(10)
  @Max(480)
  durationMinutes: number;

  @IsIn(['video', 'phone', 'in_person'])
  mode: InterviewMode;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  meetingLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  interviewerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  instructions?: string;

  @IsOptional()
  @IsBoolean()
  moveToInterviewStage?: boolean;
}
