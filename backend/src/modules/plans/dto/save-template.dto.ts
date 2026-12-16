import { Type } from 'class-transformer';
import { IsArray, IsIn, IsOptional, IsString, ValidateNested } from 'class-validator';
import { MealDto } from './meal.dto.js';

export class SaveTemplateDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsIn(['pediatric', 'adult'])
  profileType!: 'pediatric' | 'adult';

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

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
