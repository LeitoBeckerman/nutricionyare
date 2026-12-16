import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { MealDto } from './dto/meal.dto.js';
import { SavePlanDto } from './dto/save-plan.dto.js';
import { SaveTemplateDto } from './dto/save-template.dto.js';

type PlanWithDetails = Prisma.PlanAlimentarioGetPayload<{ include: { detalles: true } }>;
type TemplateWithDetails = Prisma.PlantillaPlanGetPayload<{ include: { detalles: true } }>;

@Injectable()
export class PlansService {
  constructor(private readonly prisma: PrismaService) {}

  async findPlans(professionalId: string, patientId?: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patientFilter = patientId
      ? { pacienteId: this.parseId(patientId, 'paciente'), paciente: { profesionalId: ownerId } }
      : { paciente: { profesionalId: ownerId } };
    const plans = await this.prisma.planAlimentario.findMany({
      where: { profesionalId: ownerId, ...patientFilter },
      include: { detalles: true },
      orderBy: { createdAt: 'desc' },
    });
    return plans.map((plan) => this.toPlanResponse(plan));
  }

  async savePlan(dto: SavePlanDto, professionalId: string) {
    const ownerId = this.parseId(professionalId, 'profesional');
    const patientId = this.parseId(dto.patientId, 'paciente');

    return this.prisma.$transaction(async (transaction) => {
      const patient = await transaction.paciente.findFirst({
        where: { id: patientId, profesionalId: ownerId, activo: true },
        select: { id: true },
      });
      if (!patient) throw new NotFoundException('No se encontró el paciente.');

      let templateId: bigint | null = null;
      if (dto.templateId) {
        templateId = this.parseId(dto.templateId, 'plantilla');
        const template = await transaction.plantillaPlan.findFirst({
          where: { id: templateId, profesionalId: ownerId, activa: true },
          select: { id: true },
        });
        if (!template) throw new NotFoundException('No se encontró la plantilla.');
      }

      let groupId = `plan-${randomUUID()}`;
      let version = 1;
      if (dto.basePlanId) {
        const basePlan = await transaction.planAlimentario.findFirst({
          where: {
            id: this.parseId(dto.basePlanId, 'plan'),
            profesionalId: ownerId,
            pacienteId: patientId,
          },
        });
        if (!basePlan) throw new NotFoundException('No se encontró la versión base del plan.');
        const baseMetadata = this.metadata(basePlan.metadatos);
        groupId = this.stringValue(baseMetadata.planGroupId) ?? `plan-${basePlan.id}`;
        version = Number(baseMetadata.version ?? 1) + 1;
      }

      const metadata = {
        subtitle: dto.subtitle ?? '',
        profileType: dto.profileType,
        patient: dto.patient,
        clinicalNotes: dto.clinicalNotes ?? '',
        professional: dto.professional,
        generalGuidelines: dto.generalGuidelines ?? '',
        hydration: dto.hydration ?? '',
        cookingTechniques: dto.cookingTechniques ?? '',
        foodsToPrioritizeAvoid: dto.foodsToPrioritizeAvoid ?? '',
        profileRecommendations: dto.profileRecommendations ?? '',
        planGroupId: groupId,
        version,
      };
      const saved = await transaction.planAlimentario.create({
        data: {
          profesionalId: ownerId,
          pacienteId: patientId,
          consultaId: null,
          plantillaId: templateId,
          nombre: dto.title.trim(),
          objetivo: dto.objective?.trim() ?? null,
          observaciones: dto.clinicalNotes?.trim() ?? null,
          estado: 'activo',
          metadatos: this.toJson(metadata),
          detalles: { create: dto.meals.map((meal, index) => this.toDetail(meal, index)) },
        },
        include: { detalles: true },
      });
      return this.toPlanResponse(saved);
    });
  }

  async findTemplates(professionalId: string) {
    const templates = await this.prisma.plantillaPlan.findMany({
      where: {
        profesionalId: this.parseId(professionalId, 'profesional'),
        activa: true,
      },
      include: { detalles: true },
      orderBy: { nombre: 'asc' },
    });
    return templates.map((template) => this.toTemplateResponse(template));
  }

  async createTemplate(dto: SaveTemplateDto, professionalId: string) {
    const metadata = this.templateMetadata(dto);
    const template = await this.prisma.plantillaPlan.create({
      data: {
        profesionalId: this.parseId(professionalId, 'profesional'),
        nombre: dto.name.trim(),
        descripcion: dto.description?.trim() ?? null,
        objetivo: dto.objective?.trim() ?? null,
        metadatos: this.toJson(metadata),
        detalles: { create: dto.meals.map((meal, index) => this.toDetail(meal, index)) },
      },
      include: { detalles: true },
    });
    return this.toTemplateResponse(template);
  }

  async updateTemplate(id: string, dto: SaveTemplateDto, professionalId: string) {
    const templateId = this.parseId(id, 'plantilla');
    const ownerId = this.parseId(professionalId, 'profesional');
    return this.prisma.$transaction(async (transaction) => {
      const existing = await transaction.plantillaPlan.findFirst({
        where: { id: templateId, profesionalId: ownerId, activa: true },
        select: { id: true },
      });
      if (!existing) throw new NotFoundException('No se encontró la plantilla.');
      await transaction.plantillaDetalle.deleteMany({ where: { plantillaId: templateId } });
      const template = await transaction.plantillaPlan.update({
        where: { id: templateId },
        data: {
          nombre: dto.name.trim(),
          descripcion: dto.description?.trim() ?? null,
          objetivo: dto.objective?.trim() ?? null,
          metadatos: this.toJson(this.templateMetadata(dto)),
          detalles: { create: dto.meals.map((meal, index) => this.toDetail(meal, index)) },
        },
        include: { detalles: true },
      });
      return this.toTemplateResponse(template);
    });
  }

  async deleteTemplate(id: string, professionalId: string) {
    const templateId = this.parseId(id, 'plantilla');
    const ownerId = this.parseId(professionalId, 'profesional');
    const result = await this.prisma.plantillaPlan.updateMany({
      where: { id: templateId, profesionalId: ownerId, activa: true },
      data: { activa: false },
    });
    if (result.count === 0) throw new NotFoundException('No se encontró la plantilla.');
    return { id, deleted: true };
  }

  private templateMetadata(dto: SaveTemplateDto) {
    return {
      profileType: dto.profileType,
      title: dto.title,
      subtitle: dto.subtitle ?? '',
      generalGuidelines: dto.generalGuidelines ?? '',
      hydration: dto.hydration ?? '',
      cookingTechniques: dto.cookingTechniques ?? '',
      foodsToPrioritizeAvoid: dto.foodsToPrioritizeAvoid ?? '',
      profileRecommendations: dto.profileRecommendations ?? '',
    };
  }

  private toDetail(meal: MealDto, index: number) {
    return {
      tipoComida: meal.name.trim(),
      horario: meal.time ? new Date(`1970-01-01T${meal.time}:00.000Z`) : null,
      descripcion: meal.structure?.trim() ?? null,
      alimentos: this.toJson({
        foods: meal.foods ?? '',
        portions: meal.portions ?? '',
        notes: meal.notes ?? '',
      }),
      indicaciones: meal.notes?.trim() ?? null,
      orden: index,
    };
  }

  private toPlanResponse(plan: PlanWithDetails) {
    const metadata = this.metadata(plan.metadatos);
    return {
      id: plan.id.toString(),
      planGroupId: this.stringValue(metadata.planGroupId) ?? `plan-${plan.id}`,
      version: Number(metadata.version ?? 1),
      patientId: plan.pacienteId.toString(),
      templateId: plan.plantillaId?.toString() ?? null,
      profileType: this.stringValue(metadata.profileType) ?? 'adult',
      title: plan.nombre,
      subtitle: this.stringValue(metadata.subtitle) ?? '',
      patient: metadata.patient ?? { name: '', profileType: 'adult', age: null, weightKg: null, heightCm: null, context: [] },
      clinicalNotes: this.stringValue(metadata.clinicalNotes) ?? plan.observaciones ?? '',
      professional: metadata.professional ?? {},
      objective: plan.objetivo ?? '',
      meals: plan.detalles
        .sort((left, right) => left.orden - right.orden)
        .map((detail) => this.detailToMeal(detail)),
      generalGuidelines: this.stringValue(metadata.generalGuidelines) ?? '',
      hydration: this.stringValue(metadata.hydration) ?? '',
      cookingTechniques: this.stringValue(metadata.cookingTechniques) ?? '',
      foodsToPrioritizeAvoid: this.stringValue(metadata.foodsToPrioritizeAvoid) ?? '',
      profileRecommendations: this.stringValue(metadata.profileRecommendations) ?? '',
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    };
  }

  private toTemplateResponse(template: TemplateWithDetails) {
    const metadata = this.metadata(template.metadatos);
    return {
      id: template.id.toString(),
      name: template.nombre,
      description: template.descripcion ?? '',
      profileType: this.stringValue(metadata.profileType) ?? 'adult',
      title: this.stringValue(metadata.title) ?? template.nombre,
      subtitle: this.stringValue(metadata.subtitle) ?? '',
      objective: template.objetivo ?? '',
      meals: template.detalles
        .sort((left, right) => left.orden - right.orden)
        .map((detail) => this.detailToMeal(detail)),
      generalGuidelines: this.stringValue(metadata.generalGuidelines) ?? '',
      hydration: this.stringValue(metadata.hydration) ?? '',
      cookingTechniques: this.stringValue(metadata.cookingTechniques) ?? '',
      foodsToPrioritizeAvoid: this.stringValue(metadata.foodsToPrioritizeAvoid) ?? '',
      profileRecommendations: this.stringValue(metadata.profileRecommendations) ?? '',
      createdAt: template.createdAt.toISOString(),
      updatedAt: template.updatedAt.toISOString(),
    };
  }

  private detailToMeal(detail: {
    id: bigint;
    tipoComida: string;
    horario: Date | null;
    descripcion: string | null;
    alimentos: Prisma.JsonValue | null;
    indicaciones: string | null;
  }) {
    const foods = this.metadata(detail.alimentos);
    return {
      id: detail.id.toString(),
      name: detail.tipoComida,
      time: detail.horario
        ? `${String(detail.horario.getUTCHours()).padStart(2, '0')}:${String(detail.horario.getUTCMinutes()).padStart(2, '0')}`
        : '',
      structure: detail.descripcion ?? '',
      foods: this.stringValue(foods.foods) ?? '',
      portions: this.stringValue(foods.portions) ?? '',
      notes: this.stringValue(foods.notes) ?? detail.indicaciones ?? '',
    };
  }

  private metadata(value: Prisma.JsonValue | null): Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};
  }

  private stringValue(value: unknown): string | null {
    return typeof value === 'string' ? value : null;
  }

  private toJson(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
  }

  private parseId(value: string, label: string): bigint {
    if (!/^\d+$/.test(value)) {
      throw new BadRequestException(`El ID de ${label} debe ser numérico.`);
    }
    return BigInt(value);
  }
}
