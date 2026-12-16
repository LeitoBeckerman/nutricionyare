import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { Module } from '@nestjs/common';
import { configuration } from './config/configuration.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppointmentsModule } from './modules/appointments/appointments.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConsultationsModule } from './modules/consultations/consultations.module.js';
import { PatientsModule } from './modules/patients/patients.module.js';

const environment = process.env.NODE_ENV ?? 'development';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [`.env.${environment}`, '.env'],
      load: [configuration],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().port().default(3000),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
        DATABASE_URL: Joi.string().optional(),
        DEFAULT_PROFESSIONAL_ID: Joi.number().integer().positive().optional(),
      }),
    }),
    AuthModule,
    PatientsModule,
    AppointmentsModule,
    ConsultationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
