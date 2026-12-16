import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../../database/prisma.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ConsultationsController } from './consultations.controller.js';
import { ConsultationsService } from './consultations.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ConsultationsController],
  providers: [ConsultationsService, JwtAuthGuard],
})
export class ConsultationsModule {}
