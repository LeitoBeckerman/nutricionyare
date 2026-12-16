import { IsIn, IsInt, IsISO8601, IsOptional, IsString, Max, Min } from 'class-validator';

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
}
