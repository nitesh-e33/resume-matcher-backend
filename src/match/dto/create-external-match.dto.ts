import { IsUUID, IsNotEmpty, IsString, MinLength, IsOptional } from 'class-validator';

export class CreateExternalMatchDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  jobDescriptionText: string;

  @IsOptional()
  @IsString()
  jobTitle?: string;
}
