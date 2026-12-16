import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { MealDto } from './meal.dto.js';

export class SavePlanDto {
  @IsString()
  patientId!: string;

  @IsOptional()
  @IsString()
  basePlanId?: string | null;

  @IsOptional()
  @IsString()
  templateId?: string | null;

  @IsIn(['pediatric', 'adult'])
  profileType!: 'pediatric' | 'adult';

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsObject()
  patient!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  clinicalNotes?: string;

  @IsObject()
  professional!: Record<string, unknown>;

  @IsOptional()
  @IsString()
  objective?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MealDto)
  meals!: MealDto[];

  @IsOptional()
  @IsString()
  generalGuidelines?: string;

  @IsOptional()
  @IsString()
  hydration?: string;

  @IsOptional()
  @IsString()
  cookingTechniques?: string;

  @IsOptional()
  @IsString()
  foodsToPrioritizeAvoid?: string;

  @IsOptional()
  @IsString()
  profileRecommendations?: string;
}
