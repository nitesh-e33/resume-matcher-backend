import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class GenerateJobDescriptionDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  keySkills: string;

  @IsOptional()
  @IsString()
  experienceLevel?: string;
}
