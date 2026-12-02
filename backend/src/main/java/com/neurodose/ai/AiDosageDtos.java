package com.neurodose.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Contratos DTO estritamente anonimizados (LGPD) para análise complementar de dosagem.
 * patientId e medicationId são opcionais e utilizados APENAS internamente no servidor
 * para consulta ao histórico longitudinal no MongoDB — nunca são enviados ao LLM externo.
 */
public final class AiDosageDtos {

    private AiDosageDtos() {
    }

    public record SubjectiveStatePayload(
            @Min(1) @Max(5) Integer mood,
            @Min(0) @Max(10) Integer energy,
            @Min(0) @Max(10) Integer sleep,
            @Size(max = 500) String effects,
            @Min(0) @Max(6) Integer phq2Score,
            @Min(0) @Max(6) Integer gad2Score,
            @Min(1) @Max(7) Integer cgiSeverity
    ) {}

    public record DeterministicSummaryPayload(
            @Min(0) @Max(100) Integer efficacyPrediction,
            @Size(max = 1000) String recommendation,
            @Size(max = 15) List<@Size(max = 240) String> riskHighlights
    ) {}

    public record RecentDosePoint(
            @Min(0) @Max(3650) Integer daysAgo,
            @Size(max = 40) String doseAmount,
            Boolean sameMedication,
            @Min(1) @Max(5) Integer mood,
            @Min(0) @Max(10) Integer energy,
            @Min(0) @Max(10) Integer sleep,
            @Min(0) @Max(6) Integer phq2Score,
            @Min(0) @Max(6) Integer gad2Score,
            @Min(1) @Max(7) Integer cgiSeverity,
            @Size(max = 200) String effects
    ) {}

    public record AiDosageAnalysisRequest(
            @Size(max = 100) String patientId,
            @Size(max = 100) String medicationId,
            @Min(0) @Max(150) Integer patientAge,
            @Size(max = 40) String patientGender,
            @Size(max = 200) String clinicalCondition,
            @NotBlank(message = "Nome do medicamento é obrigatório")
            @Size(max = 120) String medicationName,
            @Size(max = 120) String activeIngredient,
            @Size(max = 120) String therapeuticClass,
            @NotBlank(message = "Dose administrada é obrigatória")
            @Size(max = 40) String doseAmount,
            @Size(max = 20) String unit,
            Double minDose,
            Double maxDose,
            @Size(max = 20) String administrationTime,
            @Size(max = 240) String indication,
            @Size(max = 20) List<@Size(max = 120) String> activeMedications,
            @Size(max = 300) String allergiesSummary,
            @Valid SubjectiveStatePayload subjectiveState,
            @Valid DeterministicSummaryPayload deterministicSummary,
            @Size(max = 10) List<@Valid RecentDosePoint> recentHistory,
            Boolean forceRefresh
    ) {}

    public record AiDosageAnalysisResponse(
            String summary,
            List<String> clinicalHighlights,
            List<String> monitoringSuggestions,
            String model,
            String disclaimer,
            String generatedAt,
            String triageLevel,
            String confidence,
            String pharmacologicalRationale,
            String longitudinalTrend,
            List<String> questionsForConsultation,
            List<String> evidenceBasis,
            boolean cached,
            long latencyMs
    ) {}
}
