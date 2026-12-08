import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class AskResumeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  question: string;
}
