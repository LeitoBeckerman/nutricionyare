import { Module } from '@nestjs/common';
import { AppointmentsController } from './appointments.controller.js';
import { AppointmentsService } from './appointments.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../../database/prisma.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AppointmentsController],
  providers: [AppointmentsService, JwtAuthGuard],
})
export class AppointmentsModule {}
