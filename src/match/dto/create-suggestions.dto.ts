import { IsUUID, IsNotEmpty } from 'class-validator';

export class CreateSuggestionsDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;
}
