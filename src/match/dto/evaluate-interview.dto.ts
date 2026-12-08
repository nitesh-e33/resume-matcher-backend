import { IsUUID, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class EvaluateInterviewDto {
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;

  @IsString()
  @IsNotEmpty()
  question: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(10, { message: 'Please provide a longer answer to evaluate' })
  answer: string;
}
