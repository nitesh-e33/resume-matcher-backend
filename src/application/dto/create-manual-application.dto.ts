import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  IsIn,
} from 'class-validator';

export class CreateManualApplicationDto {
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;

  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  candidateName: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  candidateEmail?: string;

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

  @IsOptional()
  @IsUUID()
  matchResultId?: string;

  @IsOptional()
  @IsIn(['referral', 'recruiter_added'])
  source?: 'referral' | 'recruiter_added';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}
