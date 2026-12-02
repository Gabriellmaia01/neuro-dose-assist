import type {
  AiDosageNarrative,
  AnalysisResult,
  MedicationContext,
  SubjectiveState,
} from "@/services/aiService";
import type { DoseRecord } from "@/lib/doses";
import type { Patient } from "@/lib/patients";
import type { MedicationForCheck } from "@/services/drugInteractions";
import { springRequest } from "./httpClient";

export interface RecentDosePointPayload {
  daysAgo: number;
  doseAmount?: string;
  sameMedication: boolean;
  mood?: number;
  energy?: number;
  sleep?: number;
  phq2Score?: number;
  gad2Score?: number;
  cgiSeverity?: number;
  effects?: string;
}

export interface AnonymizedAiDosagePayload {
  patientAge?: number;
  patientGender?: string;
  clinicalCondition?: string;
  medicationName: string;
  activeIngredient?: string;
  therapeuticClass?: string;
  doseAmount: string;
  unit?: string;
  minDose?: number;
  maxDose?: number;
  administrationTime?: string;
  indication?: string;
  activeMedications: string[];
  allergiesSummary?: string;
  subjectiveState: {
    mood: number;
    energy: number;
    sleep: number;
    effects?: string;
    phq2Score?: number;
    gad2Score?: number;
    cgiSeverity?: number;
  };
  deterministicSummary: {
    efficacyPrediction: number;
    recommendation: string;
    riskHighlights: string[];
  };
  recentHistory?: RecentDosePointPayload[];
  forceRefresh?: boolean;
}

export interface BuildAiPayloadInput {
  patient?: Patient;
  medication?: MedicationContext;
  currentMedicationId?: string;
  doseAmount: string;
  administrationTime?: string;
  indication?: string;
  activeMedications?: MedicationForCheck[];
  subjectiveState: SubjectiveState;
  deterministicResult: AnalysisResult;
  recentDoses?: DoseRecord[];
  excludeDoseId?: string | null;
}

function toAnonymizedHistoryPoints(
  recentDoses: DoseRecord[] | undefined,
  currentMedicationId: string | undefined,
  excludeDoseId: string | null | undefined
): RecentDosePointPayload[] {
  if (!recentDoses || recentDoses.length === 0) {
    return [];
  }

  const nowMs = Date.now();
  return recentDoses
    .filter((d) => !excludeDoseId || d.id !== excludeDoseId)
    .slice(0, 10)
    .map((d) => {
      const tsMs = Date.parse(d.timestamp || d.createdAt || "");
      const daysAgo = Number.isFinite(tsMs)
        ? Math.max(0, Math.min(3650, Math.floor((nowMs - tsMs) / 86_400_000)))
        : 0;
      const st = d.subjectiveState;
      return {
        daysAgo,
        doseAmount: d.doseAmount?.trim().slice(0, 40) || undefined,
        sameMedication: Boolean(currentMedicationId && d.medicationId === currentMedicationId),
        mood: typeof st?.mood === "number" ? st.mood : undefined,
        energy: typeof st?.energy === "number" ? st.energy : undefined,
        sleep: typeof st?.sleep === "number" ? st.sleep : undefined,
        phq2Score: typeof st?.phq2Score === "number" ? st.phq2Score : undefined,
        gad2Score: typeof st?.gad2Score === "number" ? st.gad2Score : undefined,
        cgiSeverity: typeof st?.cgiSeverity === "number" ? st.cgiSeverity : undefined,
        effects: st?.effects?.trim().slice(0, 200) || undefined,
      };
    });
}

/**
 * Monta o payload estritamente anonimizado (LGPD) para o endpoint de IA.
 * Nenhum identificador pessoal (nome, e-mail, UID, ID do paciente ou notas livres) é incluído.
 */
export function buildAnonymizedAiDosagePayload(
  input: BuildAiPayloadInput
): AnonymizedAiDosagePayload {
  const {
    patient,
    medication,
    currentMedicationId,
    doseAmount,
    administrationTime,
    indication,
    activeMedications = [],
    subjectiveState,
    deterministicResult,
    recentDoses,
    excludeDoseId,
  } = input;

  const medNames = Array.from(
    new Set(
      activeMedications
        .map((m) => m.activeIngredient || m.name)
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim().slice(0, 120))
    )
  ).slice(0, 20);

  const riskHighlights = (deterministicResult.riskAssessment || [])
    .slice(0, 15)
    .map((r) => `[${r.level}] ${r.category}: ${r.description}`.slice(0, 240));

  const recentHistory = toAnonymizedHistoryPoints(
    recentDoses,
    currentMedicationId,
    excludeDoseId
  );

  return {
    patientAge: typeof patient?.age === "number" ? patient.age : undefined,
    patientGender: patient?.gender?.trim().slice(0, 40) || undefined,
    clinicalCondition: patient?.condition?.trim().slice(0, 200) || undefined,
    medicationName: (medication?.name || "Medicamento").trim().slice(0, 120),
    activeIngredient: medication?.activeIngredient?.trim().slice(0, 120) || undefined,
    therapeuticClass: medication?.therapeuticClass?.trim().slice(0, 120) || undefined,
    doseAmount: doseAmount.trim().slice(0, 40),
    unit: medication?.unit?.trim().slice(0, 20) || "mg",
    minDose: medication?.minDose,
    maxDose: medication?.maxDose,
    administrationTime: administrationTime?.trim().slice(0, 20) || undefined,
    indication: indication?.trim().slice(0, 240) || undefined,
    activeMedications: medNames,
    allergiesSummary: patient?.allergies?.trim().slice(0, 300) || undefined,
    subjectiveState: {
      mood: subjectiveState.mood,
      energy: subjectiveState.energy,
      sleep: subjectiveState.sleep,
      effects: subjectiveState.effects?.trim().slice(0, 500) || undefined,
      phq2Score: subjectiveState.phq2Score,
      gad2Score: subjectiveState.gad2Score,
      cgiSeverity: subjectiveState.cgiSeverity,
    },
    deterministicSummary: {
      efficacyPrediction: deterministicResult.efficacyPrediction,
      recommendation: (deterministicResult.recommendation || "").slice(0, 1000),
      riskHighlights,
    },
    ...(recentHistory.length > 0 ? { recentHistory } : {}),
  };
}

export async function requestAiDosageAnalysis(
  workspaceId: string,
  payload: AnonymizedAiDosagePayload,
  options?: { forceRefresh?: boolean }
): Promise<AiDosageNarrative> {
  const body: AnonymizedAiDosagePayload = options?.forceRefresh
    ? { ...payload, forceRefresh: true }
    : payload;

  return springRequest<AiDosageNarrative>(
    `/workspaces/${encodeURIComponent(workspaceId)}/ai/dosage-analysis`,
    {
      method: "POST",
      body,
      timeoutMs: 45_000,
    }
  );
}
