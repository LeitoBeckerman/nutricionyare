import { IsIn, IsISO8601, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class CreateConsultationDto {
  @IsString()
  patientId!: string;

  @IsISO8601()
  startsAt!: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes?: number;

  @IsOptional()
  @IsIn(['completed', 'reserved', 'cancelled'])
  status?: 'completed' | 'reserved' | 'cancelled';

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  clinicalSummary?: string;

  @IsOptional()
  @IsString()
  evolution?: string;

  @IsOptional()
  @IsString()
  indications?: string;

  @IsOptional()
  @IsString()
  observations?: string;
}
