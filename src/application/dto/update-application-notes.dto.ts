import { IsString } from 'class-validator';

export class UpdateApplicationNotesDto {
  @IsString()
  notes: string;
}
