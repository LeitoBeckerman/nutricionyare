import { createContext } from 'react';
import type {
  NutritionPlan,
  ProfessionalProfile,
  SaveNutritionPlanInput,
  SavePlanTemplateInput,
  PlanTemplate,
} from '../../types/nutritionPlan';

export interface PlanContextValue {
  plans: NutritionPlan[];
  templates: PlanTemplate[];
  professionalProfile: ProfessionalProfile;
  savePlan: (input: SaveNutritionPlanInput) => NutritionPlan;
  createTemplate: (input: SavePlanTemplateInput) => PlanTemplate;
  updateTemplate: (id: string, input: SavePlanTemplateInput) => void;
  deleteTemplate: (id: string) => void;
  updateProfessionalProfile: (profile: ProfessionalProfile) => void;
}

export const PlanContext = createContext<PlanContextValue | null>(null);
