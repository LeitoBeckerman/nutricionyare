import { IsISO8601, IsNumber, IsObject, IsOptional, IsString, Min } from 'class-validator';

export class CreateMeasurementDto {
  @IsISO8601()
  measuredAt!: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  heightCm?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  waistCm?: number;

  @IsOptional()
  @IsString()
  consultationId?: string;

  @IsOptional()
  @IsObject()
  otherMeasurements?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  observations?: string;
}
