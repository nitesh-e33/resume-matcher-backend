import {
  IsOptional,
  IsIn,
  IsString,
  MaxLength,
  IsBoolean,
} from 'class-validator';
import type { OfferStatus } from '../entities/application.entity';

export class UpdateOfferDto {
  @IsOptional()
  @IsIn(['draft', 'sent', 'accepted', 'declined'])
  offerStatus?: OfferStatus | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  offeredCtc?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  joiningDate?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  offerNotes?: string | null;

  @IsOptional()
  @IsBoolean()
  moveToHiredStage?: boolean;
}
