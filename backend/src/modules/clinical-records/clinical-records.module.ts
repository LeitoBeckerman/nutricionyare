import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../../database/prisma.module.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ClinicalRecordsController } from './clinical-records.controller.js';
import { ClinicalRecordsService } from './clinical-records.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [ClinicalRecordsController],
  providers: [ClinicalRecordsService, JwtAuthGuard],
})
export class ClinicalRecordsModule {}
