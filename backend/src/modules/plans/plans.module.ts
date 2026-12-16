import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../../database/prisma.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { PlansController, PlanTemplatesController } from './plans.controller.js';
import { PlansService } from './plans.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [PlansController, PlanTemplatesController],
  providers: [PlansService, JwtAuthGuard],
})
export class PlansModule {}
