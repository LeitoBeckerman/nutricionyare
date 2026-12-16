import {
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateAppointmentDto {
  @IsOptional()
  @IsISO8601()
  startsAt?: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes?: number;

  @IsOptional()
  @IsIn(['reserved', 'attended', 'cancelled', 'absent'])
  status?: 'reserved' | 'attended' | 'cancelled' | 'absent';

  @IsOptional()
  @IsString()
  evolution?: string;

  @IsOptional()
  @IsString()
  indications?: string;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weightKg?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  heightCm?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(0)
  waistCm?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  measurementObservations?: string;
}
