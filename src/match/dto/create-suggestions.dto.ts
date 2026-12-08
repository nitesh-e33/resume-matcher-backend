import {
  IsUUID,
  IsNotEmpty,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateSuggestionsDto {
  @IsUUID()
  @IsNotEmpty()
  resumeId: string;

  @ValidateIf((o: CreateSuggestionsDto) => !o.jobDescriptionText)
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId?: string;

  @ValidateIf((o: CreateSuggestionsDto) => !o.jobDescriptionId)
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  jobDescriptionText?: string;
}
