import { IsUUID, IsNotEmpty } from 'class-validator';

export class CreateCandidateMatchDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;
}
