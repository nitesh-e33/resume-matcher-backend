import { IsString, IsNotEmpty, MinLength, IsOptional } from 'class-validator';

export class CreateJobDescriptionDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(20, { message: 'Job description must be at least 20 characters' })
  rawText: string;

  @IsOptional()
  @IsString()
  companyName?: string;
}
