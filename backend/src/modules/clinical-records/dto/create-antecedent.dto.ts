import { IsIn, IsISO8601, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateAntecedentDto {
  @IsIn(['antecedente_medico', 'alergia', 'intolerancia', 'medicacion', 'otro'])
  type!: string;

  @IsString()
  @MinLength(1)
  description!: string;

  @IsISO8601({ strict: true })
  recordedAt!: string;

  @IsOptional()
  @IsString()
  observations?: string;
}
