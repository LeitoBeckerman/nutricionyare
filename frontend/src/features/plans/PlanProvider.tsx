import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  MealMoment,
  NutritionPlan,
  PlanTemplate,
  ProfessionalProfile,
  SaveNutritionPlanInput,
  SavePlanTemplateInput,
} from '../../types/nutritionPlan';
import { PlanContext } from './PlanContext';
import {
  createPlanTemplateRecord,
  deletePlanTemplateRecord,
  getPlanRecords,
  getPlanTemplateRecords,
  savePlanRecord,
  updatePlanTemplateRecord,
} from './planService';
import { getErrorMessage } from '../../utils/getErrorMessage';

const pediatricMeals: MealMoment[] = [
  {
    id: 'pediatric-breakfast',
    name: 'Desayuno',
    time: '',
    structure: 'Lácteo adecuado, cereal blando y fruta madura.',
    foods: 'Avena cocida con pera madura pisada.',
    portions: 'Porciones pequeñas y adecuadas a las señales de hambre y saciedad.',
    notes: 'Ofrecer sentado y siempre con supervisión adulta.',
  },
  {
    id: 'pediatric-morning-snack',
    name: 'Colación mañana',
    time: '',
    structure: 'Fruta madura en textura segura.',
    foods: 'Banana madura pisada o fruta blanda en trozos adecuados.',
    portions: 'Según apetito; no forzar.',
    notes: '',
  },
  {
    id: 'pediatric-lunch',
    name: 'Almuerzo',
    time: '',
    structure: 'Verduras, alimento proteico y cereal o tubérculo.',
    foods: 'Verduras tiernas, pollo desmenuzado y papa bien cocida.',
    portions: 'Adaptar la textura y el tamaño a las habilidades del niño.',
    notes: 'Evitar alimentos duros, redondos o resbaladizos enteros.',
  },
  {
    id: 'pediatric-afternoon-snack',
    name: 'Merienda',
    time: '',
    structure: 'Lácteo adecuado y fruta o cereal blando.',
    foods: 'Yogur natural sin azúcar con fruta madura pisada.',
    portions: 'Cantidad orientativa según apetito.',
    notes: '',
  },
  {
    id: 'pediatric-late-snack',
    name: 'Colación tarde',
    time: '',
    structure: 'Opción simple y de textura segura si corresponde.',
    foods: 'Fruta madura o preparación blanda.',
    portions: 'Ofrecer solo si resulta adecuada para la rutina.',
    notes: '',
  },
  {
    id: 'pediatric-dinner',
    name: 'Cena',
    time: '',
    structure: 'Preparación familiar con verduras y proteína tierna.',
    foods: 'Tortilla bien cocida con verduras blandas.',
    portions: 'Porciones pequeñas, con posibilidad de repetir según apetito.',
    notes: 'Mantener una experiencia tranquila y acompañada.',
  },
];

const adultMeals: MealMoment[] = [
  {
    id: 'adult-breakfast',
    name: 'Desayuno',
    time: '08:00',
    structure: 'Fuente de proteína, cereal o pan y fruta según preferencia.',
    foods: 'Yogur natural, avena y fruta fresca.',
    portions: 'Ajustar a objetivo, apetito y contexto clínico.',
    notes: '',
  },
  {
    id: 'adult-morning-snack',
    name: 'Colación mañana',
    time: '10:00',
    structure: 'Opción práctica con fruta y/o proteína.',
    foods: 'Fruta fresca y un puñado de frutos secos, si son adecuados.',
    portions: 'Según necesidad individual.',
    notes: '',
  },
  {
    id: 'adult-lunch',
    name: 'Almuerzo',
    time: '13:00',
    structure: 'Verduras, proteína y cereal o tubérculo.',
    foods: 'Ensalada variada, legumbres y arroz integral.',
    portions: 'Definir en consulta de acuerdo con el objetivo.',
    notes: '',
  },
  {
    id: 'adult-afternoon-snack',
    name: 'Merienda',
    time: '15:00',
    structure: 'Combinación de proteína y cereal o fruta.',
    foods: 'Tostada integral con queso y tomate.',
    portions: 'Ajustar a horarios y apetito.',
    notes: '',
  },
  {
    id: 'adult-late-snack',
    name: 'Colación tarde',
    time: '17:00',
    structure: 'Colación opcional según rutina y hambre.',
    foods: 'Fruta o yogur natural.',
    portions: 'Según necesidad individual.',
    notes: '',
  },
  {
    id: 'adult-dinner',
    name: 'Cena',
    time: '21:00',
    structure: 'Verduras y una fuente de proteína; cereal según necesidad.',
    foods: 'Verduras al horno con huevo o pescado.',
    portions: 'Ajustar al objetivo y actividad del día.',
    notes: '',
  },
];

const pediatricTemplate: SavePlanTemplateInput = {
  name: 'Plantilla pediátrica inicial',
  description: 'Estructura adaptable para alimentación complementaria y familiar.',
  profileType: 'pediatric',
  title: 'Plan de Alimentación Saludable',
  subtitle: 'Orientación nutricional pediátrica',
  objective: 'Acompañar una alimentación variada, segura y respetuosa de las señales de hambre y saciedad.',
  meals: pediatricMeals,
  generalGuidelines:
    'Organizar los momentos de comida de acuerdo con la rutina familiar y las señales del niño. Evitar presionar y ofrecer variedad de alimentos.',
  hydration: 'Ofrecer agua segura durante el día y con las comidas. La lactancia continúa según las pautas acordadas con la profesional.',
  cookingTechniques:
    'Priorizar preparaciones caseras, bien cocidas y de textura adecuada: hervido, vapor, horno o guisos tiernos.',
  foodsToPrioritizeAvoid:
    'Priorizar alimentos variados y poco procesados. Evitar agregar sal o azúcar de forma rutinaria.',
  profileRecommendations:
    'Prevención de atragantamiento: evitar alimentos duros, redondos o resbaladizos enteros; cortar uvas y tomates cherry a lo largo; ofrecer carnes tiernas y desmenuzadas; frutos secos molidos o en pasta fina, nunca enteros. Supervisar siempre durante las comidas y respetar la dinámica familiar.',
};

const adultTemplate: SavePlanTemplateInput = {
  name: 'Plantilla adulta inicial',
  description: 'Distribución diaria editable para objetivos y rutinas individuales.',
  profileType: 'adult',
  title: 'Plan de Alimentación y Distribución Diaria',
  subtitle: 'Guía de organización alimentaria',
  objective: 'Favorecer una alimentación variada y una distribución de comidas compatible con el objetivo acordado en consulta.',
  meals: adultMeals,
  generalGuidelines:
    'Mantener una organización flexible de las comidas y adaptar los intervalos a la rutina, el hambre y las necesidades individuales.',
  hydration: 'Distribuir la ingesta de agua segura durante el día y ajustar las recomendaciones al contexto individual.',
  cookingTechniques:
    'Alternar preparaciones al horno, plancha, vapor y guisos; priorizar técnicas que requieran poca grasa añadida.',
  foodsToPrioritizeAvoid:
    'Priorizar alimentos frescos o mínimamente procesados, verduras, frutas, legumbres y fuentes de proteína variadas.',
  profileRecommendations:
    'Sostener regularidad sin rigidez. Incorporar caminatas o actividad física solo si corresponde al contexto y a las indicaciones profesionales. No se incluyen pautas de medicación.',
};

const defaultProfessional: ProfessionalProfile = {
  brand: 'NutriYare',
  name: '',
  title: '',
  registration: '',
  contact: '',
};

function createInitialTemplates(): PlanTemplate[] {
  const createdAt = new Date().toISOString();
  return [
    { ...pediatricTemplate, id: 'template-pediatric-initial', createdAt, updatedAt: createdAt },
    { ...adultTemplate, id: 'template-adult-initial', createdAt, updatedAt: createdAt },
  ];
}

interface PlanProviderProps {
  children: ReactNode;
}

export function PlanProvider({ children }: PlanProviderProps) {
  const hasSession = Boolean(window.sessionStorage.getItem('nutriquenta_session'));
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [templates, setTemplates] = useState<PlanTemplate[]>(() =>
    hasSession ? [] : createInitialTemplates(),
  );
  const [planLoadError, setPlanLoadError] = useState('');
  const [professionalProfile, setProfessionalProfile] =
    useState<ProfessionalProfile>(defaultProfessional);
  const plansRef = useRef(plans);
  const templatesRef = useRef(templates);
  const nextPlanId = useRef(1);
  const nextTemplateId = useRef(1);

  useEffect(() => {
    if (!hasSession) return;
    let isMounted = true;
    Promise.all([getPlanRecords(), getPlanTemplateRecords()])
      .then(([savedPlans, savedTemplates]) => {
        if (!isMounted) return;
        plansRef.current = savedPlans;
        templatesRef.current = savedTemplates;
        setPlans(savedPlans);
        setTemplates(savedTemplates);
        setPlanLoadError('');
      })
      .catch((error: unknown) => {
        if (isMounted) setPlanLoadError(getErrorMessage(error));
      });
    return () => {
      isMounted = false;
    };
  }, [hasSession]);

  const savePlan = useCallback(async (input: SaveNutritionPlanInput): Promise<NutritionPlan> => {
    if (hasSession) {
      const savedPlan = await savePlanRecord(input);
      const updatedPlans = [savedPlan, ...plansRef.current];
      plansRef.current = updatedPlans;
      setPlans(updatedPlans);
      setPlanLoadError('');
      return savedPlan;
    }
    const currentPlans = plansRef.current;
    const basePlan = input.basePlanId
      ? currentPlans.find((plan) => plan.id === input.basePlanId)
      : undefined;
    const planGroupId = basePlan?.planGroupId ?? `plan-group-${nextPlanId.current}`;
    const version = basePlan
      ? currentPlans
          .filter((plan) => plan.planGroupId === basePlan.planGroupId)
          .reduce((latest, plan) => Math.max(latest, plan.version), 0) + 1
      : 1;
    const timestamp = new Date().toISOString();
    const plan: NutritionPlan = {
      ...input,
      id: `nutrition-plan-${nextPlanId.current}`,
      planGroupId,
      version,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    nextPlanId.current += 1;
    const updatedPlans = [plan, ...currentPlans];
    plansRef.current = updatedPlans;
    setPlans(updatedPlans);
    return plan;
  }, [hasSession]);

  const createTemplate = useCallback(async (input: SavePlanTemplateInput): Promise<PlanTemplate> => {
    if (hasSession) {
      const template = await createPlanTemplateRecord(input);
      const updatedTemplates = [template, ...templatesRef.current];
      templatesRef.current = updatedTemplates;
      setTemplates(updatedTemplates);
      setPlanLoadError('');
      return template;
    }
    const timestamp = new Date().toISOString();
    const template: PlanTemplate = {
      ...input,
      id: `nutrition-template-${nextTemplateId.current}`,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    nextTemplateId.current += 1;
    const updatedTemplates = [template, ...templatesRef.current];
    templatesRef.current = updatedTemplates;
    setTemplates(updatedTemplates);
    return template;
  }, [hasSession]);

  const updateTemplate = useCallback(async (id: string, input: SavePlanTemplateInput) => {
    if (hasSession) {
      const savedTemplate = await updatePlanTemplateRecord(id, input);
      const updatedTemplates = templatesRef.current.map((template) =>
        template.id === id ? savedTemplate : template,
      );
      templatesRef.current = updatedTemplates;
      setTemplates(updatedTemplates);
      setPlanLoadError('');
      return;
    }
    const updatedTemplates = templatesRef.current.map((template) =>
      template.id === id
        ? { ...template, ...input, updatedAt: new Date().toISOString() }
        : template,
    );
    templatesRef.current = updatedTemplates;
    setTemplates(updatedTemplates);
  }, [hasSession]);

  const deleteTemplate = useCallback(async (id: string) => {
    if (hasSession) await deletePlanTemplateRecord(id);
    const updatedTemplates = templatesRef.current.filter((template) => template.id !== id);
    templatesRef.current = updatedTemplates;
    setTemplates(updatedTemplates);
  }, [hasSession]);

  const updateProfessionalProfile = useCallback((profile: ProfessionalProfile) => {
    setProfessionalProfile(profile);
  }, []);

  const value = useMemo(
    () => ({
      plans,
      templates,
      planLoadError,
      professionalProfile,
      savePlan,
      createTemplate,
      updateTemplate,
      deleteTemplate,
      updateProfessionalProfile,
    }),
    [
      plans,
      templates,
      planLoadError,
      professionalProfile,
      savePlan,
      createTemplate,
      updateTemplate,
      deleteTemplate,
      updateProfessionalProfile,
    ],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}
