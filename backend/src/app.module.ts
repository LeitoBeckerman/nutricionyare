import { ConfigModule } from '@nestjs/config';
import Joi from 'joi';
import { Module } from '@nestjs/common';
import { resolve } from 'node:path';
import { configuration } from './config/configuration.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AppointmentsModule } from './modules/appointments/appointments.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ConsultationsModule } from './modules/consultations/consultations.module.js';
import { PatientsModule } from './modules/patients/patients.module.js';
import { PlansModule } from './modules/plans/plans.module.js';
import { ClinicalRecordsModule } from './modules/clinical-records/clinical-records.module.js';

const environment = process.env.NODE_ENV ?? 'development';
const projectRoot = resolve(__dirname, '../..');
const environmentFiles = environment === 'development'
  ? [
      resolve(projectRoot, '.env.development'),
      resolve(projectRoot, '.env'),
    ]
  : [resolve(projectRoot, `.env.${environment}`)];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: environmentFiles,
      load: [configuration],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().port().default(3000),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
        DATABASE_URL: Joi.string().uri({ scheme: ['postgresql', 'postgres'] }).optional(),
        JWT_SECRET: Joi.string().min(32).required(),
      }),
    }),
    AuthModule,
    PatientsModule,
    AppointmentsModule,
    ConsultationsModule,
    PlansModule,
    ClinicalRecordsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
