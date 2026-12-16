import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { usePlans } from '../features/plans/usePlans';
import { usePatients } from '../features/patients/usePatients';
import type { Patient } from '../features/patients/PatientContext';
import type {
  MealMoment,
  NutritionPlan,
  NutritionPlanProfile,
  PatientPlanSnapshot,
  PlanContent,
  PlanTemplate,
  SaveNutritionPlanInput,
  SavePlanTemplateInput,
} from '../types/nutritionPlan';
import styles from './PlanesPage.module.css';
import { getErrorMessage } from '../utils/getErrorMessage';

interface PlanDraft extends PlanContent {
  title: string;
  subtitle: string;
  weightKg: string;
  heightCm: string;
  clinicalNotes: string;
}

interface DuplicatePlanContent {
  profileType: NutritionPlanProfile;
  title: string;
  subtitle: string;
  content: PlanContent;
}

const mealNames = [
  'Desayuno',
  'Colación mañana',
  'Almuerzo',
  'Merienda',
  'Colación tarde',
  'Cena',
];

function cloneMeals(meals: MealMoment[]): MealMoment[] {
  return meals.map((meal) => ({ ...meal }));
}

function getPlanContent(source: PlanContent): PlanContent {
  return {
    objective: source.objective,
    meals: cloneMeals(source.meals),
    generalGuidelines: source.generalGuidelines,
    hydration: source.hydration,
    cookingTechniques: source.cookingTechniques,
    foodsToPrioritizeAvoid: source.foodsToPrioritizeAvoid,
    profileRecommendations: source.profileRecommendations,
  };
}

function templateToInput(template: PlanTemplate): SavePlanTemplateInput {
  return {
    name: template.name,
    description: template.description,
    profileType: template.profileType,
    title: template.title,
    subtitle: template.subtitle,
    ...getPlanContent(template),
  };
}

function planToContent(plan: NutritionPlan): PlanContent {
  return getPlanContent(plan);
}

function createDraftFromPatient(
  patient: Patient,
  templates: PlanTemplate[],
): PlanDraft {
  const template = templates.find((item) => item.profileType === patient.profileType);
  const content = template ? getPlanContent(template) : {
    objective: '',
    meals: mealNames.map((name, index) => ({
      id: `${patient.profileType}-meal-${index + 1}`,
      name,
      time: '',
      structure: '',
      foods: '',
      portions: '',
      notes: '',
    })),
    generalGuidelines: '',
    hydration: '',
    cookingTechniques: '',
    foodsToPrioritizeAvoid: '',
    profileRecommendations: '',
  };

  return {
    ...content,
    title: template?.title ?? (
      patient.profileType === 'pediatric'
        ? 'Plan de Alimentación Saludable'
        : 'Plan de Alimentación y Distribución Diaria'
    ),
    subtitle: template?.subtitle ?? '',
    weightKg: String(patient.weightKg),
    heightCm: String(patient.heightCm),
    clinicalNotes: patient.profileType === 'pediatric' ? patient.safetyGuidance : '',
  };
}

function createDraftFromPlan(plan: NutritionPlan): PlanDraft {
  return {
    ...planToContent(plan),
    title: plan.title,
    subtitle: plan.subtitle,
    weightKg: plan.patient.weightKg === null ? '' : String(plan.patient.weightKg),
    heightCm: plan.patient.heightCm === null ? '' : String(plan.patient.heightCm),
    clinicalNotes: plan.clinicalNotes,
  };
}

function patientSnapshot(
  patient: Patient,
  weightKg: number,
  heightCm: number,
): PatientPlanSnapshot {
  const context: string[] = [];
  if (patient.profileType === 'pediatric') {
    if (patient.feeding.trim()) context.push(`Lactancia / alimentación: ${patient.feeding.trim()}`);
    if (patient.safetyGuidance.trim()) {
      context.push(`Pauta de seguridad registrada: ${patient.safetyGuidance.trim()}`);
    }
    if (patient.observations.trim()) context.push(`Observaciones: ${patient.observations.trim()}`);
    return {
      name: patient.name,
      profileType: patient.profileType,
      age: `${patient.ageMonths} meses`,
      weightKg,
      heightCm,
      context,
    };
  }

  const bmi = weightKg / ((heightCm / 100) ** 2);
  context.push(`IMC calculado para este plan: ${bmi.toFixed(1)} kg/m²`);
  if (patient.bodyFatPercent !== null) {
    context.push(`Porcentaje de grasa corporal registrado: ${patient.bodyFatPercent}%`);
  }
  if (patient.labAnalysis.trim()) context.push(`Análisis de laboratorio: ${patient.labAnalysis.trim()}`);
  if (patient.dietEvolution.trim()) context.push(`Evolución de dieta: ${patient.dietEvolution.trim()}`);
  if (patient.pathologies.trim()) context.push(`Patologías registradas: ${patient.pathologies.trim()}`);
  if (patient.sportsNutrition.trim()) {
    context.push(`Nutrición deportiva: ${patient.sportsNutrition.trim()}`);
  }
  if (patient.observations.trim()) context.push(`Observaciones: ${patient.observations.trim()}`);

  return {
    name: patient.name,
    profileType: patient.profileType,
    age: null,
    weightKg,
    heightCm,
    context,
  };
}

function formatNumber(value: number): string {
  return value.toLocaleString('es-AR', { maximumFractionDigits: 1 });
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-AR', { dateStyle: 'long' }).format(new Date(value));
}

interface MealScheduleEditorProps {
  profileType: NutritionPlanProfile;
  meals: MealMoment[];
  onChange: (meals: MealMoment[]) => void;
}

function MealScheduleEditor({ profileType, meals, onChange }: MealScheduleEditorProps) {
  const nextId = useRef(1);
  const pediatric = profileType === 'pediatric';

  function updateMeal(index: number, field: keyof MealMoment, value: string) {
    onChange(
      meals.map((meal, mealIndex) =>
        mealIndex === index ? { ...meal, [field]: value } : meal,
      ),
    );
  }

  function addMeal() {
    const newMeal: MealMoment = {
      id: `custom-meal-${Date.now()}-${nextId.current}`,
      name: 'Nuevo momento',
      time: '',
      structure: '',
      foods: '',
      portions: '',
      notes: '',
    };
    nextId.current += 1;
    onChange([...meals, newMeal]);
  }

  return (
    <div className={styles.mealEditor}>
      <div className={styles.sectionHeading}>
        <div>
          <h3>Distribución diaria</h3>
          <p>Adapta los momentos de comida; puedes agregar o quitar los que no correspondan.</p>
        </div>
        <button className={styles.secondaryButton} onClick={addMeal} type="button">
          Agregar momento
        </button>
      </div>
      {meals.length === 0 && (
        <p className={styles.emptyState}>No hay momentos cargados. Puedes agregarlos según la rutina.</p>
      )}
      <div className={styles.mealList}>
        {meals.map((meal, index) => (
          <fieldset className={styles.mealCard} key={meal.id}>
            <legend>{meal.name || `Momento ${index + 1}`}</legend>
            <div className={styles.mealFields}>
              <label>
                Momento del día
                <input
                  aria-label={`Momento ${index + 1} - nombre`}
                  onChange={(event) => updateMeal(index, 'name', event.target.value)}
                  value={meal.name}
                />
              </label>
              <label>
                Horario orientativo
                <input
                  aria-label={`Momento ${index + 1} - horario`}
                  onChange={(event) => updateMeal(index, 'time', event.target.value)}
                  type="time"
                  value={meal.time}
                />
              </label>
              <label className={styles.fullWidth}>
                {pediatric ? 'Estructura sugerida' : 'Opciones / estructura de comida'}
                <textarea
                  aria-label={`Momento ${index + 1} - estructura`}
                  onChange={(event) => updateMeal(index, 'structure', event.target.value)}
                  rows={2}
                  value={meal.structure}
                />
              </label>
              <label className={styles.fullWidth}>
                {pediatric ? 'Preparaciones y texturas' : 'Alimentos y preparaciones'}
                <textarea
                  aria-label={`Momento ${index + 1} - alimentos`}
                  onChange={(event) => updateMeal(index, 'foods', event.target.value)}
                  rows={2}
                  value={meal.foods}
                />
              </label>
              <label>
                Porciones / cantidades orientativas
                <textarea
                  aria-label={`Momento ${index + 1} - porciones`}
                  onChange={(event) => updateMeal(index, 'portions', event.target.value)}
                  rows={2}
                  value={meal.portions}
                />
              </label>
              <label>
                Aclaraciones puntuales
                <textarea
                  aria-label={`Momento ${index + 1} - aclaraciones`}
                  onChange={(event) => updateMeal(index, 'notes', event.target.value)}
                  rows={2}
                  value={meal.notes}
                />
              </label>
            </div>
            <button
              aria-label={`Quitar ${meal.name || `momento ${index + 1}`}`}
              className={styles.textButton}
              onClick={() => onChange(meals.filter((_, mealIndex) => mealIndex !== index))}
              type="button"
            >
              Quitar momento
            </button>
          </fieldset>
        ))}
      </div>
    </div>
  );
}

interface ContentFieldsProps {
  profileType: NutritionPlanProfile;
  content: PlanContent;
  onChange: (content: Partial<PlanContent>) => void;
}

function ContentFields({ profileType, content, onChange }: ContentFieldsProps) {
  const pediatric = profileType === 'pediatric';
  return (
    <>
      <label className={styles.fullWidth}>
        Objetivo del plan *
        <textarea
          onChange={(event) => onChange({ objective: event.target.value })}
          required
          rows={3}
          value={content.objective}
        />
      </label>
      <MealScheduleEditor
        meals={content.meals}
        onChange={(meals) => onChange({ meals })}
        profileType={profileType}
      />
      <div className={styles.fieldGrid}>
        <label>
          Pautas generales
          <textarea
            onChange={(event) => onChange({ generalGuidelines: event.target.value })}
            rows={4}
            value={content.generalGuidelines}
          />
        </label>
        <label>
          Hidratación
          <textarea
            onChange={(event) => onChange({ hydration: event.target.value })}
            rows={4}
            value={content.hydration}
          />
        </label>
        <label>
          Técnicas de cocción
          <textarea
            onChange={(event) => onChange({ cookingTechniques: event.target.value })}
            rows={4}
            value={content.cookingTechniques}
          />
        </label>
        <label>
          {pediatric ? 'Alimentos y hábitos a priorizar o evitar' : 'Alimentos a priorizar o limitar'}
          <textarea
            onChange={(event) => onChange({ foodsToPrioritizeAvoid: event.target.value })}
            rows={4}
            value={content.foodsToPrioritizeAvoid}
          />
        </label>
        <label className={styles.fullWidth}>
          {pediatric ? 'Seguridad y recomendaciones pediátricas' : 'Pautas generales y actividad física'}
          <textarea
            onChange={(event) => onChange({ profileRecommendations: event.target.value })}
            rows={4}
            value={content.profileRecommendations}
          />
        </label>
      </div>
    </>
  );
}

interface PlanDocumentProps {
  plan: NutritionPlan;
}

function PlanDocument({ plan }: PlanDocumentProps) {
  const patientDetails = [
    { label: 'Paciente', value: plan.patient.name },
    { label: 'Edad', value: plan.patient.age ?? '' },
    {
      label: 'Peso',
      value: plan.patient.weightKg === null ? '' : `${formatNumber(plan.patient.weightKg)} kg`,
    },
    {
      label: 'Talla',
      value: plan.patient.heightCm === null ? '' : `${formatNumber(plan.patient.heightCm)} cm`,
    },
  ].filter((detail) => detail.value.trim());
  const generalSections = [
    { title: 'Pautas generales', text: plan.generalGuidelines },
    { title: 'Hidratación', text: plan.hydration },
    { title: 'Técnicas de cocción', text: plan.cookingTechniques },
    { title: 'Alimentos y hábitos', text: plan.foodsToPrioritizeAvoid },
  ].filter((item) => item.text.trim());
  const recommendations = [plan.profileRecommendations, plan.clinicalNotes]
    .map((item) => item.trim())
    .filter(Boolean);
  const signatures = [
    plan.professional.name,
    plan.professional.title,
    plan.professional.registration ? `Matrícula: ${plan.professional.registration}` : '',
    plan.professional.contact,
  ].filter((item) => item.trim());
  const meals = plan.meals.filter((meal) =>
    [meal.name, meal.time, meal.structure, meal.foods, meal.portions, meal.notes]
      .some((value) => value.trim()),
  );

  return (
    <article aria-label="Documento del plan alimentario" className={styles.document}>
      <header className={styles.documentHeader}>
        <p className={styles.documentBrand}>{plan.professional.brand || 'NutriYare'}</p>
        <p className={styles.documentDate}>Elaborado el {formatDate(plan.createdAt)}</p>
        <h1>{plan.title}</h1>
        {plan.subtitle.trim() && <p className={styles.documentSubtitle}>{plan.subtitle}</p>}
      </header>

      <section className={styles.documentSection}>
        <h2>Datos del paciente</h2>
        <dl className={styles.patientDetails}>
          {patientDetails.map((detail) => (
            <div key={detail.label}>
              <dt>{detail.label}</dt>
              <dd>{detail.value}</dd>
            </div>
          ))}
        </dl>
        {plan.patient.context.length > 0 && (
          <ul className={styles.contextList}>
            {plan.patient.context.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
          </ul>
        )}
      </section>

      {plan.objective.trim() && (
        <section className={styles.documentSection}>
          <h2>Objetivo del plan</h2>
          <p>{plan.objective}</p>
        </section>
      )}

      {meals.length > 0 && (
        <section className={styles.documentSection}>
          <h2>Distribución diaria de comidas</h2>
          <div className={styles.documentMeals}>
            {meals.map((meal) => (
              <section className={styles.documentMeal} key={meal.id}>
                <h3>
                  {meal.name || 'Momento de comida'}
                  {meal.time.trim() && <span> · {meal.time}</span>}
                </h3>
                {meal.structure.trim() && <p><strong>Estructura:</strong> {meal.structure}</p>}
                {meal.foods.trim() && <p><strong>Preparaciones:</strong> {meal.foods}</p>}
                {meal.portions.trim() && <p><strong>Porciones:</strong> {meal.portions}</p>}
                {meal.notes.trim() && <p><strong>Aclaraciones:</strong> {meal.notes}</p>}
              </section>
            ))}
          </div>
        </section>
      )}

      {generalSections.length > 0 && (
        <section className={styles.documentSection}>
          <h2>Pautas generales, hidratación y recomendaciones</h2>
          {generalSections.map((item) => (
            <div className={styles.documentTextItem} key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </section>
      )}

      {recommendations.length > 0 && (
        <section className={styles.documentSection}>
          <h2>Seguridad y consideraciones particulares</h2>
          {recommendations.map((item, index) => <p key={`${index}-${item}`}>{item}</p>)}
        </section>
      )}

      {signatures.length > 0 && (
        <footer className={styles.documentSignature}>
          <h2>Firma profesional</h2>
          {signatures.map((item) => <p key={item}>{item}</p>)}
        </footer>
      )}
    </article>
  );
}

export function PlanesPage() {
  const { patients } = usePatients();
  const {
    plans,
    templates,
    planLoadError,
    professionalProfile,
    savePlan,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    updateProfessionalProfile,
  } = usePlans();
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [draft, setDraft] = useState<PlanDraft>({
    title: '',
    subtitle: '',
    weightKg: '',
    heightCm: '',
    clinicalNotes: '',
    objective: '',
    meals: [],
    generalGuidelines: '',
    hydration: '',
    cookingTechniques: '',
    foodsToPrioritizeAvoid: '',
    profileRecommendations: '',
  });
  const [basePlanId, setBasePlanId] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [duplicateContent, setDuplicateContent] = useState<DuplicatePlanContent | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [templateComposerOpen, setTemplateComposerOpen] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateEditor, setTemplateEditor] = useState<{
    id: string | null;
    draft: SavePlanTemplateInput;
  } | null>(null);
  const [pendingDeleteTemplateId, setPendingDeleteTemplateId] = useState<string | null>(null);
  const [previewPlan, setPreviewPlan] = useState<NutritionPlan | null>(null);
  const selectedPatient = patients.find((patient) => patient.id === selectedPatientId);
  const patientPlans = useMemo(
    () => plans
      .filter((plan) => plan.patientId === selectedPatientId)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt)),
    [plans, selectedPatientId],
  );
  const latestVersions = useMemo(() => {
    const latest = new Map<string, number>();
    plans.forEach((plan) => {
      latest.set(plan.planGroupId, Math.max(latest.get(plan.planGroupId) ?? 0, plan.version));
    });
    return latest;
  }, [plans]);

  function updateDraftField<Field extends Exclude<keyof PlanDraft, 'meals'>>(
    field: Field,
    value: PlanDraft[Field],
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function updateDraftContent(content: Partial<PlanContent>) {
    setDraft((current) => ({ ...current, ...content }));
  }

  function handlePatientChange(patientId: string) {
    const patient = patients.find((item) => item.id === patientId);
    setSelectedPatientId(patientId);
    setBasePlanId(null);
    setSelectedTemplateId(
      duplicateContent
        ? null
        : templates.find((item) => item.profileType === patient?.profileType)?.id ?? null,
    );
    setPreviewPlan(null);
    setStatusMessage('');
    if (!patient) {
      setDraft({
        title: '',
        subtitle: '',
        weightKg: '',
        heightCm: '',
        clinicalNotes: '',
        objective: '',
        meals: [],
        generalGuidelines: '',
        hydration: '',
        cookingTechniques: '',
        foodsToPrioritizeAvoid: '',
        profileRecommendations: '',
      });
      return;
    }

    const patientDraft = createDraftFromPatient(patient, templates);
    if (duplicateContent?.profileType === patient.profileType) {
      setDraft({
        ...patientDraft,
        title: duplicateContent.title,
        subtitle: duplicateContent.subtitle,
        ...getPlanContent(duplicateContent.content),
      });
    } else {
      setDraft(patientDraft);
    }
    setDuplicateContent(null);
  }

  function handleApplyTemplate(template: PlanTemplate) {
    if (!selectedPatient || selectedPatient.profileType !== template.profileType) {
      setStatusMessage('Selecciona un paciente con el mismo perfil que la plantilla.');
      return;
    }
    const patientDraft = createDraftFromPatient(selectedPatient, templates);
    setDraft({
      ...patientDraft,
      title: template.title,
      subtitle: template.subtitle,
      ...getPlanContent(template),
    });
    setBasePlanId(null);
    setSelectedTemplateId(template.id);
    setDuplicateContent(null);
    setStatusMessage(`Plantilla "${template.name}" aplicada. Revisa y personaliza el plan.`);
  }

  function buildPlanInput(): SaveNutritionPlanInput | null {
    if (!selectedPatient) {
      setStatusMessage('Selecciona un paciente antes de guardar o previsualizar el plan.');
      return null;
    }
    const weightKg = Number(draft.weightKg);
    const heightCm = Number(draft.heightCm);
    if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(heightCm) || heightCm <= 0) {
      setStatusMessage('Ingresa un peso y una talla válidos para este plan.');
      return null;
    }
    if (!draft.title.trim() || !draft.objective.trim()) {
      setStatusMessage('Completa el título y el objetivo del plan.');
      return null;
    }

    return {
      ...getPlanContent(draft),
      basePlanId,
      templateId: selectedTemplateId,
      patientId: selectedPatient.id,
      profileType: selectedPatient.profileType,
      title: draft.title.trim(),
      subtitle: draft.subtitle.trim(),
      patient: patientSnapshot(selectedPatient, weightKg, heightCm),
      clinicalNotes: draft.clinicalNotes.trim(),
      professional: { ...professionalProfile },
    };
  }

  async function handleSavePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = buildPlanInput();
    if (!input) return;
    try {
      const savedPlan = await savePlan(input);
      setBasePlanId(savedPlan.id);
      setStatusMessage(
        `Plan guardado para ${savedPlan.patient.name} (versión ${savedPlan.version}).`,
      );
    } catch (error) {
      setStatusMessage(`No se pudo guardar el plan: ${getErrorMessage(error)}`);
    }
  }

  function openPreview() {
    const input = buildPlanInput();
    if (!input) return;
    const timestamp = new Date().toISOString();
    const basePlan = basePlanId ? plans.find((plan) => plan.id === basePlanId) : undefined;
    setPreviewPlan({
      ...input,
      id: 'preview-plan',
      planGroupId: basePlan?.planGroupId ?? 'preview-group',
      version: basePlan ? basePlan.version + 1 : 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  function openSavedPlan(plan: NutritionPlan) {
    const patient = patients.find((item) => item.id === plan.patientId);
    if (!patient) {
      setStatusMessage('No se encontró el paciente vinculado a este plan.');
      return;
    }
    setSelectedPatientId(patient.id);
    setDraft(createDraftFromPlan(plan));
    setBasePlanId(plan.id);
    setSelectedTemplateId(plan.templateId ?? null);
    setDuplicateContent(null);
    setStatusMessage(`Versión ${plan.version} cargada para revisión. Al guardar se creará una nueva versión.`);
    document.getElementById('plan-editor-heading')?.scrollIntoView?.({ behavior: 'smooth' });
  }

  function duplicateSavedPlan(plan: NutritionPlan) {
    setSelectedPatientId('');
    setDraft({
      ...createDraftFromPlan(plan),
      weightKg: '',
      heightCm: '',
      clinicalNotes: '',
    });
    setBasePlanId(null);
    setSelectedTemplateId(null);
    setDuplicateContent({
      profileType: plan.profileType,
      title: plan.title,
      subtitle: plan.subtitle,
      content: planToContent(plan),
    });
    setPreviewPlan(null);
    setStatusMessage('Elige el paciente destinatario. No se copiarán sus datos clínicos ni personales.');
    document.getElementById('plan-patient-select')?.scrollIntoView?.({ behavior: 'smooth' });
  }

  function startNewPlan() {
    if (selectedPatient) {
      setDraft(createDraftFromPatient(selectedPatient, templates));
      setSelectedTemplateId(
        templates.find((item) => item.profileType === selectedPatient.profileType)?.id ?? null,
      );
    }
    setBasePlanId(null);
    setDuplicateContent(null);
    setPreviewPlan(null);
    setStatusMessage('Borrador nuevo iniciado.');
  }

  async function handleSaveAsTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedPatient) {
      setStatusMessage('Selecciona un paciente para definir el perfil de la plantilla.');
      return;
    }
    const input = buildPlanInput();
    if (!input) return;
    try {
      await createTemplate({
        name: templateName.trim(),
        description: templateDescription.trim(),
        profileType: input.profileType,
        title: input.title,
        subtitle: input.subtitle,
        ...getPlanContent(input),
      });
      setTemplateComposerOpen(false);
      setTemplateName('');
      setTemplateDescription('');
      setStatusMessage('Plantilla creada sin datos personales ni notas clínicas del paciente.');
    } catch (error) {
      setStatusMessage(`No se pudo crear la plantilla: ${getErrorMessage(error)}`);
    }
  }

  function editTemplate(template: PlanTemplate) {
    setTemplateEditor({ id: template.id, draft: templateToInput(template) });
  }

  async function duplicateTemplate(template: PlanTemplate) {
    const input = templateToInput(template);
    try {
      await createTemplate({ ...input, name: `Copia de ${template.name}` });
      setStatusMessage(`Se creó una copia de la plantilla "${template.name}".`);
    } catch (error) {
      setStatusMessage(`No se pudo duplicar la plantilla: ${getErrorMessage(error)}`);
    }
  }

  async function handleTemplateEditorSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!templateEditor) return;
    try {
      if (templateEditor.id) {
        await updateTemplate(templateEditor.id, templateEditor.draft);
        setStatusMessage('Plantilla actualizada. Las versiones anteriores de planes no se modificaron.');
      } else {
        await createTemplate(templateEditor.draft);
        setStatusMessage('Plantilla guardada.');
      }
      setTemplateEditor(null);
    } catch (error) {
      setStatusMessage(`No se pudo guardar la plantilla: ${getErrorMessage(error)}`);
    }
  }

  function updateTemplateDraft(content: Partial<SavePlanTemplateInput>) {
    setTemplateEditor((current) =>
      current ? { ...current, draft: { ...current.draft, ...content } } : current,
    );
  }

  function updateProfessionalField(
    field: keyof typeof professionalProfile,
    value: string,
  ) {
    updateProfessionalProfile({ ...professionalProfile, [field]: value });
  }

  const selectedProfileLabel = selectedPatient?.profileType === 'pediatric'
    ? 'Pediátrico'
    : selectedPatient?.profileType === 'adult'
      ? 'Adulto'
      : '';

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <Link className={styles.backLink} to="/">← Inicio</Link>
          <p className={styles.eyebrow}>Planificación nutricional</p>
          <h1>Planes alimentarios</h1>
          <p className={styles.lead}>
            Crea planes personalizados, reutiliza plantillas y prepara documentos A4 para imprimir.
          </p>
        </div>
        <button className={styles.secondaryButton} onClick={startNewPlan} type="button">
          Nuevo borrador
        </button>
      </header>

      {planLoadError && <p role="alert">No se pudieron cargar los planes: {planLoadError}</p>}

      <details className={`${styles.panel} ${styles.professionalSettings}`}>
        <summary>Datos de profesional y firma</summary>
        <p className={styles.panelDescription}>
          Se guardan en el estado de esta sesión y se copian al documento cuando guardas un plan.
        </p>
        <div className={styles.fieldGrid}>
          <label>
            Marca / consultorio
            <input
              onChange={(event) => updateProfessionalField('brand', event.target.value)}
              value={professionalProfile.brand}
            />
          </label>
          <label>
            Nombre profesional
            <input
              onChange={(event) => updateProfessionalField('name', event.target.value)}
              value={professionalProfile.name}
            />
          </label>
          <label>
            Título profesional
            <input
              onChange={(event) => updateProfessionalField('title', event.target.value)}
              value={professionalProfile.title}
            />
          </label>
          <label>
            Matrícula
            <input
              onChange={(event) => updateProfessionalField('registration', event.target.value)}
              value={professionalProfile.registration}
            />
          </label>
          <label className={styles.fullWidth}>
            Contacto
            <input
              onChange={(event) => updateProfessionalField('contact', event.target.value)}
              value={professionalProfile.contact}
            />
          </label>
        </div>
      </details>

      <section aria-labelledby="plan-patient-heading" className={`${styles.panel} ${styles.patientPanel}`}>
        <div className={styles.panelTitle}>
          <div>
            <p className={styles.eyebrow}>Paciente y contexto</p>
            <h2 id="plan-patient-heading">¿Para quién es el plan?</h2>
          </div>
          {selectedProfileLabel && <span className={styles.profileBadge}>{selectedProfileLabel}</span>}
        </div>
        <label className={styles.patientSelectLabel} htmlFor="plan-patient-select">
          Paciente *
        </label>
        <select
          id="plan-patient-select"
          onChange={(event) => handlePatientChange(event.target.value)}
          value={selectedPatientId}
        >
          <option value="">Selecciona un paciente</option>
          {patients.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {patient.name} · {patient.profileType === 'pediatric' ? 'Pediátrico' : 'Adulto'} · ID {patient.id}
            </option>
          ))}
        </select>
        {selectedPatient && (
          <div className={styles.patientSummary}>
            <strong>{selectedPatient.name}</strong>
            <span>
              {selectedPatient.profileType === 'pediatric'
                ? `${selectedPatient.ageMonths} meses`
                : `IMC de ficha ${selectedPatient.bmi.toFixed(1)}`}
            </span>
            <span>Los cambios de peso y talla del plan no modifican la ficha del paciente.</span>
          </div>
        )}
        {duplicateContent && (
          <button
            className={styles.textButton}
            onClick={() => {
              setDuplicateContent(null);
              setDraft({
                title: '',
                subtitle: '',
                weightKg: '',
                heightCm: '',
                clinicalNotes: '',
                objective: '',
                meals: [],
                generalGuidelines: '',
                hydration: '',
                cookingTechniques: '',
                foodsToPrioritizeAvoid: '',
                profileRecommendations: '',
              });
              setStatusMessage('Duplicación cancelada.');
            }}
            type="button"
          >
            Cancelar duplicación
          </button>
        )}
      </section>

      {selectedPatient ? (
        <form aria-labelledby="plan-editor-heading" className={`${styles.panel} ${styles.editorPanel}`} onSubmit={handleSavePlan}>
          <div className={styles.panelTitle}>
            <div>
              <p className={styles.eyebrow}>Editor</p>
              <h2 id="plan-editor-heading">Contenido del plan</h2>
            </div>
            {basePlanId && <span className={styles.versionBadge}>Nueva versión</span>}
          </div>
          <div className={styles.fieldGrid}>
            <label>
              Título del documento *
              <input
                onChange={(event) => updateDraftField('title', event.target.value)}
                required
                value={draft.title}
              />
            </label>
            <label>
              Subtítulo
              <input
                onChange={(event) => updateDraftField('subtitle', event.target.value)}
                value={draft.subtitle}
              />
            </label>
            <label>
              Peso para este plan (kg) *
              <input
                min="0.1"
                onChange={(event) => updateDraftField('weightKg', event.target.value)}
                required
                step="0.1"
                type="number"
                value={draft.weightKg}
              />
            </label>
            <label>
              Talla / altura para este plan (cm) *
              <input
                min="1"
                onChange={(event) => updateDraftField('heightCm', event.target.value)}
                required
                step="0.1"
                type="number"
                value={draft.heightCm}
              />
            </label>
          </div>

          <ContentFields
            content={draft}
            onChange={updateDraftContent}
            profileType={selectedPatient.profileType}
          />

          <label className={styles.fullWidth}>
            {selectedPatient.profileType === 'pediatric'
              ? 'Observaciones clínicas y seguridad particulares'
              : 'Consideraciones clínicas y recordatorios profesionales'}
            <textarea
              onChange={(event) => updateDraftField('clinicalNotes', event.target.value)}
              placeholder={
                selectedPatient.profileType === 'adult'
                  ? 'Ingresa solo las indicaciones pertinentes; no se sugieren medicamentos.'
                  : 'Añade consideraciones propias de este paciente.'
              }
              rows={4}
              value={draft.clinicalNotes}
            />
          </label>

          <div className={styles.actionRow}>
            <button className={styles.primaryButton} type="submit">
              {basePlanId ? 'Guardar nueva versión' : 'Guardar plan'}
            </button>
            <button className={styles.secondaryButton} onClick={openPreview} type="button">
              Vista previa A4
            </button>
            <button
              className={styles.secondaryButton}
              onClick={() => {
                setTemplateName(draft.title);
                setTemplateDescription('');
                setTemplateComposerOpen((open) => !open);
              }}
              type="button"
            >
              Guardar como plantilla
            </button>
          </div>
        </form>
      ) : (
        <section className={`${styles.panel} ${styles.emptyPatientPanel}`}>
          <h2>Selecciona un paciente para empezar</h2>
          <p>El perfil determina si el editor utiliza la estructura pediátrica o adulta.</p>
        </section>
      )}

      {templateComposerOpen && selectedPatient && (
        <form className={`${styles.panel} ${styles.templateComposer}`} onSubmit={handleSaveAsTemplate}>
          <div className={styles.panelTitle}>
            <div>
              <p className={styles.eyebrow}>Biblioteca reutilizable</p>
              <h2>Guardar estructura como plantilla</h2>
            </div>
          </div>
          <p className={styles.panelDescription}>
            Se excluyen nombre, peso, talla, contexto del paciente y observaciones clínicas particulares.
          </p>
          <div className={styles.fieldGrid}>
            <label>
              Nombre de la plantilla *
              <input
                onChange={(event) => setTemplateName(event.target.value)}
                required
                value={templateName}
              />
            </label>
            <label>
              Descripción *
              <input
                onChange={(event) => setTemplateDescription(event.target.value)}
                required
                value={templateDescription}
              />
            </label>
          </div>
          <div className={styles.actionRow}>
            <button className={styles.primaryButton} type="submit">Guardar plantilla</button>
            <button className={styles.secondaryButton} onClick={() => setTemplateComposerOpen(false)} type="button">
              Cancelar
            </button>
          </div>
        </form>
      )}

      <section aria-labelledby="templates-heading" className={`${styles.panel} ${styles.templateLibrary}`}>
        <div className={styles.panelTitle}>
          <div>
            <p className={styles.eyebrow}>Biblioteca</p>
            <h2 id="templates-heading">Plantillas disponibles</h2>
          </div>
          <span className={styles.countBadge}>{templates.length}</span>
        </div>
        <p className={styles.panelDescription}>
          Las plantillas guardan estructuras reutilizables, no información personal ni clínica del paciente.
        </p>
        <div className={styles.recordList}>
          {templates.map((template) => (
            <article className={styles.templateCard} key={template.id}>
              <div className={styles.recordHeader}>
                <div>
                  <h3>{template.name}</h3>
                  <p>{template.description}</p>
                </div>
                <span className={styles.profileBadge}>
                  {template.profileType === 'pediatric' ? 'Pediátrica' : 'Adulta'}
                </span>
              </div>
              <p className={styles.recordDate}>
                Creada {formatDate(template.createdAt)} · Editada {formatDate(template.updatedAt)}
              </p>
              <div className={styles.actionRow}>
                <button
                  className={styles.primaryButton}
                  disabled={!selectedPatient || selectedPatient.profileType !== template.profileType}
                  onClick={() => handleApplyTemplate(template)}
                  type="button"
                >
                  Aplicar a paciente
                </button>
                <button className={styles.secondaryButton} onClick={() => editTemplate(template)} type="button">
                  Editar
                </button>
                <button className={styles.secondaryButton} onClick={() => duplicateTemplate(template)} type="button">
                  Duplicar
                </button>
                {pendingDeleteTemplateId === template.id ? (
                  <>
                    <button
                      className={styles.dangerButton}
                      onClick={async () => {
                        try {
                          await deleteTemplate(template.id);
                          setPendingDeleteTemplateId(null);
                          setStatusMessage(`Plantilla "${template.name}" eliminada.`);
                        } catch (error) {
                          setStatusMessage(`No se pudo eliminar la plantilla: ${getErrorMessage(error)}`);
                        }
                      }}
                      type="button"
                    >
                      Confirmar eliminación
                    </button>
                    <button
                      className={styles.textButton}
                      onClick={() => setPendingDeleteTemplateId(null)}
                      type="button"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button
                    className={styles.textButton}
                    onClick={() => setPendingDeleteTemplateId(template.id)}
                    type="button"
                  >
                    Eliminar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="history-heading" className={`${styles.panel} ${styles.historyPanel}`}>
        <div className={styles.panelTitle}>
          <div>
            <p className={styles.eyebrow}>Versiones guardadas</p>
            <h2 id="history-heading">Historial de planes</h2>
          </div>
          <span className={styles.countBadge}>{patientPlans.length}</span>
        </div>
        {!selectedPatient ? (
          <p className={styles.emptyState}>Selecciona un paciente para consultar su historial.</p>
        ) : patientPlans.length === 0 ? (
          <p className={styles.emptyState}>Todavía no hay planes guardados para {selectedPatient.name}.</p>
        ) : (
          <div className={styles.recordList}>
            {patientPlans.map((plan) => (
              <article className={styles.historyCard} key={plan.id}>
                <div className={styles.recordHeader}>
                  <div>
                    <h3>{plan.title}</h3>
                    <p>{plan.subtitle || 'Sin subtítulo'}</p>
                  </div>
                  {latestVersions.get(plan.planGroupId) === plan.version && (
                    <span className={styles.latestBadge}>Versión más reciente</span>
                  )}
                </div>
                <p className={styles.recordDate}>
                  {formatDate(plan.createdAt)} · Versión {plan.version}
                </p>
                <div className={styles.actionRow}>
                  <button className={styles.secondaryButton} onClick={() => setPreviewPlan(plan)} type="button">
                    Ver documento
                  </button>
                  <button className={styles.secondaryButton} onClick={() => openSavedPlan(plan)} type="button">
                    Reabrir
                  </button>
                  <button className={styles.secondaryButton} onClick={() => duplicateSavedPlan(plan)} type="button">
                    Duplicar para paciente
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {statusMessage && <p aria-live="polite" className={styles.statusMessage} role="status">{statusMessage}</p>}

      {previewPlan && (
        <section aria-label="Vista previa del plan" className={styles.previewPanel}>
          <div className={styles.previewToolbar}>
            <div>
              <p className={styles.eyebrow}>Vista previa</p>
              <h2>Documento A4</h2>
              <p>Usa “Guardar como PDF” en el diálogo de impresión del navegador.</p>
            </div>
            <div className={styles.actionRow}>
              <button className={styles.primaryButton} onClick={() => window.print()} type="button">
                Imprimir / Guardar como PDF
              </button>
              <button className={styles.secondaryButton} onClick={() => setPreviewPlan(null)} type="button">
                Cerrar vista previa
              </button>
            </div>
          </div>
          <PlanDocument plan={previewPlan} />
        </section>
      )}

      {templateEditor && (
        <div className={styles.modalBackdrop}>
          <section
            aria-labelledby="template-editor-heading"
            aria-modal="true"
            className={styles.templateModal}
            role="dialog"
          >
            <div className={styles.panelTitle}>
              <div>
                <p className={styles.eyebrow}>Plantilla {templateEditor.id ? 'editable' : 'nueva'}</p>
                <h2 id="template-editor-heading">
                  {templateEditor.id ? 'Editar plantilla' : 'Crear plantilla'}
                </h2>
              </div>
              <button className={styles.textButton} onClick={() => setTemplateEditor(null)} type="button">
                Cerrar
              </button>
            </div>
            <form className={styles.templateModalForm} onSubmit={handleTemplateEditorSubmit}>
              <div className={styles.fieldGrid}>
                <label>
                  Nombre *
                  <input
                    onChange={(event) => updateTemplateDraft({ name: event.target.value })}
                    required
                    value={templateEditor.draft.name}
                  />
                </label>
                <label>
                  Tipo de perfil
                  <input
                    readOnly
                    value={templateEditor.draft.profileType === 'pediatric' ? 'Pediátrico' : 'Adulto'}
                  />
                </label>
                <label>
                  Descripción *
                  <input
                    onChange={(event) => updateTemplateDraft({ description: event.target.value })}
                    required
                    value={templateEditor.draft.description}
                  />
                </label>
                <label>
                  Título del documento *
                  <input
                    onChange={(event) => updateTemplateDraft({ title: event.target.value })}
                    required
                    value={templateEditor.draft.title}
                  />
                </label>
                <label className={styles.fullWidth}>
                  Subtítulo
                  <input
                    onChange={(event) => updateTemplateDraft({ subtitle: event.target.value })}
                    value={templateEditor.draft.subtitle}
                  />
                </label>
              </div>
              <ContentFields
                content={templateEditor.draft}
                onChange={updateTemplateDraft}
                profileType={templateEditor.draft.profileType}
              />
              <div className={styles.actionRow}>
                <button className={styles.primaryButton} type="submit">Guardar plantilla</button>
                <button className={styles.secondaryButton} onClick={() => setTemplateEditor(null)} type="button">
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
