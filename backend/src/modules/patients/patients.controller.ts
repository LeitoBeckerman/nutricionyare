import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
import { PatientsService } from './patients.service.js';

@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get()
  findAll() {
    return this.patientsService.findAll();
  }

  @Post()
  create(@Body() patient: CreatePatientDto) {
    return this.patientsService.create(patient);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() patient: UpdatePatientDto) {
    return this.patientsService.update(id, patient);
  }
}
