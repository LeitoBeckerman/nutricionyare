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
  planLoadError: string;
  professionalProfile: ProfessionalProfile;
  savePlan: (input: SaveNutritionPlanInput) => Promise<NutritionPlan>;
  createTemplate: (input: SavePlanTemplateInput) => Promise<PlanTemplate>;
  updateTemplate: (id: string, input: SavePlanTemplateInput) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;
  updateProfessionalProfile: (profile: ProfessionalProfile) => void;
}

export const PlanContext = createContext<PlanContextValue | null>(null);
