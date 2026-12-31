import {
  IsOptional,
  IsInt,
  Min,
  Max,
  IsIn,
  IsString,
  MaxLength,
} from 'class-validator';
import type { ScorecardRecommendation } from '../entities/application.entity';

export class UpdateScorecardDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  technical?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  communication?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  problemSolving?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  cultureFit?: number | null;

  @IsOptional()
  @IsIn(['strong_yes', 'yes', 'hold', 'no'])
  recommendation?: ScorecardRecommendation | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string | null;
}
