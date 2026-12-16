import type { PatientProfileType } from '../features/patients/PatientContext';

export type NutritionPlanProfile = PatientProfileType;

export interface MealMoment {
  id: string;
  name: string;
  time: string;
  structure: string;
  foods: string;
  portions: string;
  notes: string;
}

export interface PlanContent {
  objective: string;
  meals: MealMoment[];
  generalGuidelines: string;
  hydration: string;
  cookingTechniques: string;
  foodsToPrioritizeAvoid: string;
  profileRecommendations: string;
}

export interface PatientPlanSnapshot {
  name: string;
  profileType: NutritionPlanProfile;
  age: string | null;
  weightKg: number | null;
  heightCm: number | null;
  context: string[];
}

export interface ProfessionalProfile {
  brand: string;
  name: string;
  title: string;
  registration: string;
  contact: string;
}

export interface NutritionPlan extends PlanContent {
  id: string;
  planGroupId: string;
  version: number;
  patientId: string;
  templateId?: string | null;
  profileType: NutritionPlanProfile;
  title: string;
  subtitle: string;
  patient: PatientPlanSnapshot;
  clinicalNotes: string;
  professional: ProfessionalProfile;
  createdAt: string;
  updatedAt: string;
}

export interface PlanTemplate extends PlanContent {
  id: string;
  name: string;
  description: string;
  profileType: NutritionPlanProfile;
  title: string;
  subtitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveNutritionPlanInput extends PlanContent {
  basePlanId: string | null;
  templateId?: string | null;
  patientId: string;
  profileType: NutritionPlanProfile;
  title: string;
  subtitle: string;
  patient: PatientPlanSnapshot;
  clinicalNotes: string;
  professional: ProfessionalProfile;
}

export interface SavePlanTemplateInput extends PlanContent {
  name: string;
  description: string;
  profileType: NutritionPlanProfile;
  title: string;
  subtitle: string;
}
