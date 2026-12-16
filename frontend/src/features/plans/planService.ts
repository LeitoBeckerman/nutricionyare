import { api } from '../../services/api';
import type {
  NutritionPlan,
  PlanTemplate,
  SaveNutritionPlanInput,
  SavePlanTemplateInput,
} from '../../types/nutritionPlan';

export async function getPlanRecords(): Promise<NutritionPlan[]> {
  const response = await api.get<NutritionPlan[]>('/plans');
  return response.data;
}

export async function getPlanTemplateRecords(): Promise<PlanTemplate[]> {
  const response = await api.get<PlanTemplate[]>('/plan-templates');
  return response.data;
}

export async function savePlanRecord(input: SaveNutritionPlanInput): Promise<NutritionPlan> {
  const response = await api.post<NutritionPlan>('/plans', input);
  return response.data;
}

export async function createPlanTemplateRecord(
  input: SavePlanTemplateInput,
): Promise<PlanTemplate> {
  const response = await api.post<PlanTemplate>('/plan-templates', input);
  return response.data;
}

export async function updatePlanTemplateRecord(
  id: string,
  input: SavePlanTemplateInput,
): Promise<PlanTemplate> {
  const response = await api.patch<PlanTemplate>(
    `/plan-templates/${encodeURIComponent(id)}`,
    input,
  );
  return response.data;
}

export async function deletePlanTemplateRecord(id: string): Promise<void> {
  await api.delete(`/plan-templates/${encodeURIComponent(id)}`);
}
