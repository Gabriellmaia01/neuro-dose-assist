import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildAnonymizedAiDosagePayload,
  requestAiDosageAnalysis,
} from "@/services/spring/aiDosageService";
import { setSpringTokenResolver } from "@/services/spring/httpClient";
import type { Patient } from "@/lib/patients";
import type { AnalysisResult } from "@/services/aiService";
import type { DoseRecord } from "@/lib/doses";

describe("aiDosageService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setSpringTokenResolver(async () => "fake-jwt-token");
  });

  it("monta payload e histórico longitudinal anonimizados sem vazar PII (nome, id, notas)", () => {
    const patient: Patient = {
      id: "patient-secret-id-123",
      name: "Maria Clara da Silva",
      age: 42,
      gender: "Feminino",
      condition: "TAG",
      clinicalHistory: "CPF 123.456.789-00, mora na Rua X",
      allergies: "Dipirona",
    };

    const deterministic: AnalysisResult = {
      recommendation: "Manter 50mg pela manhã",
      efficacyPrediction: 84,
      riskAssessment: [
        { category: "Faixa", level: "Baixo", description: "Dentro da faixa terapêutica" },
      ],
      postDoseInsights: [],
    };

    const recentDoses: DoseRecord[] = [
      {
        id: "dose-current",
        patientId: "patient-secret-id-123",
        medicationId: "med-sertralina",
        doseAmount: "50",
        time: "08:00",
        indication: "TAG",
        subjectiveState: { mood: 4, energy: 7, sleep: 8, effects: "Nenhum" },
        analysis: deterministic,
        timestamp: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      },
      {
        id: "dose-prev-1",
        patientId: "patient-secret-id-123",
        medicationId: "med-sertralina",
        doseAmount: "25",
        time: "08:00",
        indication: "TAG",
        subjectiveState: { mood: 3, energy: 6, sleep: 6, effects: "Leve náusea", phq2Score: 3 },
        analysis: deterministic,
        timestamp: new Date(Date.now() - 5 * 86_400_000).toISOString(),
        createdAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
      },
    ];

    const payload = buildAnonymizedAiDosagePayload({
      patient,
      medication: {
        name: "Sertralina",
        brandName: "Zoloft",
        activeIngredient: "Cloridrato de sertralina",
        therapeuticClass: "ISRS",
        minDose: 25,
        maxDose: 200,
        unit: "mg",
      },
      currentMedicationId: "med-sertralina",
      doseAmount: "50",
      administrationTime: "08:00",
      indication: "Ansiedade generalizada",
      activeMedications: [{ name: "Sertralina", activeIngredient: "Sertralina" }],
      subjectiveState: { mood: 4, energy: 7, sleep: 8, effects: "Nenhum" },
      deterministicResult: deterministic,
      recentDoses,
      excludeDoseId: "dose-current",
    });

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("Maria Clara");
    expect(serialized).not.toContain("patient-secret-id-123");
    expect(serialized).not.toContain("123.456.789-00");
    expect(serialized).not.toContain("dose-prev-1");
    expect(payload.recentHistory).toHaveLength(1);
    expect(payload.recentHistory?.[0].sameMedication).toBe(true);
    expect(payload.recentHistory?.[0].doseAmount).toBe("25");
    expect(payload.recentHistory?.[0].daysAgo).toBeGreaterThanOrEqual(4);
  });

  it("envia POST com forceRefresh quando solicitado e retorna o parecer v2", async () => {
    const mockResponse = {
      summary: "Resumo clínico estruturado.",
      clinicalHighlights: ["Dose adequada"],
      monitoringSuggestions: ["Observar sono"],
      model: "nvidia/nemotron-3.5-lightning:free",
      disclaimer: "Apoio à decisão clínica.",
      generatedAt: "2026-12-02T04:00:00Z",
      triageLevel: "rotina",
      confidence: "alta",
      pharmacologicalRationale: "Perfil ISRS matinal.",
      questionsForConsultation: ["Como esteve a qualidade do sono?"],
      evidenceBasis: ["Faixa posológica verificada"],
      cached: false,
      latencyMs: 620,
    };

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify(mockResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const payload = buildAnonymizedAiDosagePayload({
      doseAmount: "50",
      subjectiveState: { mood: 4, energy: 7, sleep: 7, effects: "" },
      deterministicResult: {
        recommendation: "Manter",
        efficacyPrediction: 80,
        riskAssessment: [],
        postDoseInsights: [],
      },
    });

    const result = await requestAiDosageAnalysis("workspace-1", payload, { forceRefresh: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const sentBody = JSON.parse(String(fetchSpy.mock.calls[0][1]?.body));
    expect(sentBody.forceRefresh).toBe(true);
    expect(result.triageLevel).toBe("rotina");
    expect(result.confidence).toBe("alta");
  });
});
