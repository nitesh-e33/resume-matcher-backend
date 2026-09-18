import { IsUUID, IsNotEmpty } from 'class-validator';

export class CreateMatchDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;
}
