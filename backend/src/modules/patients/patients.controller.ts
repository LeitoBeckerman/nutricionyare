import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { PatientsService } from './patients.service.js';

@Controller('patients')
@UseGuards(JwtAuthGuard)
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.patientsService.findAll(request.user.professionalId);
  }

  @Post()
  create(@Body() patient: CreatePatientDto, @Req() request: AuthenticatedRequest) {
    return this.patientsService.create(patient, request.user.professionalId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() patient: UpdatePatientDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.patientsService.update(id, patient, request.user.professionalId);
  }
}
