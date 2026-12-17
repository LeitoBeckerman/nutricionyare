import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import { CreateAntecedentDto } from './dto/create-antecedent.dto.js';
import { CreateMeasurementDto } from './dto/create-measurement.dto.js';
import { ClinicalRecordsService } from './clinical-records.service.js';

@Controller('patients/:patientId')
@UseGuards(JwtAuthGuard)
export class ClinicalRecordsController {
  constructor(private readonly clinicalRecordsService: ClinicalRecordsService) {}

  @Get('measurements')
  findMeasurements(
    @Param('patientId') patientId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clinicalRecordsService.findMeasurements(
      patientId,
      request.user.professionalId,
    );
  }

  @Get('attentions')
  findAttentions(
    @Param('patientId') patientId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clinicalRecordsService.findAttentions(
      patientId,
      request.user.professionalId,
      from,
      to,
    );
  }

  @Post('measurements')
  createMeasurement(
    @Param('patientId') patientId: string,
    @Body() measurement: CreateMeasurementDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clinicalRecordsService.createMeasurement(
      patientId,
      measurement,
      request.user.professionalId,
    );
  }

  @Get('antecedents')
  findAntecedents(
    @Param('patientId') patientId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clinicalRecordsService.findAntecedents(
      patientId,
      request.user.professionalId,
    );
  }

  @Post('antecedents')
  createAntecedent(
    @Param('patientId') patientId: string,
    @Body() antecedent: CreateAntecedentDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.clinicalRecordsService.createAntecedent(
      patientId,
      antecedent,
      request.user.professionalId,
    );
  }
}
