import { IsUUID, IsNotEmpty, IsOptional } from 'class-validator';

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
}
