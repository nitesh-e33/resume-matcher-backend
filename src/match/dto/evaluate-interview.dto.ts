import {
  IsUUID,
  IsNotEmpty,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class EvaluateInterviewDto {
  @ValidateIf((o: EvaluateInterviewDto) => !o.jobDescriptionText)
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId?: string;

  @ValidateIf((o: EvaluateInterviewDto) => !o.jobDescriptionId)
  @IsString()
  @IsNotEmpty()
  @MinLength(20)
  jobDescriptionText?: string;

  @IsString()
  @IsNotEmpty()
  question: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Please provide a longer answer to evaluate' })
  answer: string;
}
