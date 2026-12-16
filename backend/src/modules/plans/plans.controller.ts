import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard.js';
import { SavePlanDto } from './dto/save-plan.dto.js';
import { SaveTemplateDto } from './dto/save-template.dto.js';
import { PlansService } from './plans.service.js';

@Controller('plans')
@UseGuards(JwtAuthGuard)
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  findPlans(
    @Query('patientId') patientId: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.plansService.findPlans(request.user.professionalId, patientId);
  }

  @Post()
  savePlan(@Body() plan: SavePlanDto, @Req() request: AuthenticatedRequest) {
    return this.plansService.savePlan(plan, request.user.professionalId);
  }
}

@Controller('plan-templates')
@UseGuards(JwtAuthGuard)
export class PlanTemplatesController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  findTemplates(@Req() request: AuthenticatedRequest) {
    return this.plansService.findTemplates(request.user.professionalId);
  }

  @Post()
  createTemplate(
    @Body() template: SaveTemplateDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.plansService.createTemplate(template, request.user.professionalId);
  }

  @Patch(':id')
  updateTemplate(
    @Param('id') id: string,
    @Body() template: SaveTemplateDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.plansService.updateTemplate(id, template, request.user.professionalId);
  }

  @Delete(':id')
  deleteTemplate(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    return this.plansService.deleteTemplate(id, request.user.professionalId);
  }
}
