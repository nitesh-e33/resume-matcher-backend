import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateApplicationDto {
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;

  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsOptional()
  @IsUUID()
  matchResultId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  noticePeriod?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  currentCtc?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  expectedCtc?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  portfolioUrl?: string;
}
