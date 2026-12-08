import {
  IsUUID,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateCoverLetterDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @ValidateIf((o: CreateCoverLetterDto) => !o.jobDescriptionText)
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId?: string;

  @ValidateIf((o: CreateCoverLetterDto) => !o.jobDescriptionId)
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  jobDescriptionText?: string;

  @IsOptional()
  @IsString()
  tone?: string;
}
