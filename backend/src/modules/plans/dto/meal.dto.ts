import { IsOptional, IsString, Matches } from 'class-validator';

export class MealDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  name!: string;

  @IsOptional()
  @Matches(/^$|^([01]\d|2[0-3]):[0-5]\d$/)
  time?: string;

  @IsOptional()
  @IsString()
  structure?: string;

  @IsOptional()
  @IsString()
  foods?: string;

  @IsOptional()
  @IsString()
  portions?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
