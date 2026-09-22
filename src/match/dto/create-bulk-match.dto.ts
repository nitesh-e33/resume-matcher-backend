import {
  IsUUID,
  IsNotEmpty,
  IsArray,
  IsOptional,
  ArrayMinSize,
} from 'class-validator';

export class CreateBulkMatchDto {
  @IsUUID()
  @IsNotEmpty()
  jobDescriptionId: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  resumeIds?: string[];
}
