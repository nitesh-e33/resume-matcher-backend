import { IsUUID, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCoverLetterDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;

  @IsOptional()
  @IsString()
  tone?: string;
}
