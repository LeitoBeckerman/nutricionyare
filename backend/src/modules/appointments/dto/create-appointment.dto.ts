import { IsISO8601, IsInt, IsString, Min, Max, MinLength } from 'class-validator';

export class CreateAppointmentDto {
  @IsString()
  patientId!: string;

  @IsISO8601()
  startsAt!: string;

  @IsInt()
  @Min(15)
  @Max(480)
  durationMinutes!: number;

  @IsString()
  @MinLength(1)
  reason!: string;
}
