import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import { CreateConsultationDto } from './dto/create-consultation.dto.js';
import { ConsultationsService } from './consultations.service.js';

@Controller('consultations')
@UseGuards(JwtAuthGuard)
export class ConsultationsController {
  constructor(private readonly consultationsService: ConsultationsService) {}

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.consultationsService.findAll(request.user.professionalId);
  }

  @Post()
  create(
    @Body() consultation: CreateConsultationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.consultationsService.create(consultation, request.user.professionalId);
  }
}
