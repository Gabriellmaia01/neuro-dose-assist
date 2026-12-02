package com.neurodose.ai;

import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisResponse;
import com.neurodose.ai.LongitudinalContextAggregator.LongitudinalSummary;
import com.neurodose.ai.NeuroPsychRulesEngine.ClinicalGroundingReport;
import com.neurodose.ai.NeuroPsychRulesEngine.ClinicalRuleFinding;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Guardrail pós-geração para pareceres clínicos:
 * 1) Garante o Deterministic Floor: o LLM nunca pode rebaixar um nível de triagem crítico;
 * 2) Injeta alertas prioritários obrigatórios se omitidos pelo modelo;
 * 3) Suaviza comandos prescritivos imperativos indevidos para linguagem de apoio à decisão.
 */
@Component
public class ClinicalOutputValidator {

    private static final Pattern IMPERATIVE_PRESCRIPTION = Pattern.compile(
            "(?i)\\b(aumente|reduza|dobre|triplique|prescreva|inicie\\s+imediatamente)\\s+(a\\s+dose|para\\s+\\d+|\\d+\\s*mg)"
    );

    public AiDosageAnalysisResponse enforce(
            AiDosageAnalysisResponse raw,
            ClinicalGroundingReport grounding,
            LongitudinalSummary longitudinal,
            long latencyMs,
            boolean cached
    ) {
        String effectiveTriage = NeuroPsychRulesEngine.maxTriage(
                grounding.minimumTriageLevel(),
                raw.triageLevel()
        );

        String safeSummary = softenImperatives(raw.summary());
        String safeRationale = raw.pharmacologicalRationale() != null && !raw.pharmacologicalRationale().isBlank()
                ? softenImperatives(raw.pharmacologicalRationale())
                : null;

        List<String> highlights = new ArrayList<>();
        // Se houver achados prioritários determinísticos, garante que estejam refletidos no topo
        String combinedRawHighlights = String.join(" ", raw.clinicalHighlights()).toLowerCase(Locale.ROOT);
        for (ClinicalRuleFinding finding : grounding.findings()) {
            if (NeuroPsychRulesEngine.TRIAGE_PRIORITARIO.equals(finding.severity())) {
                String tagLower = finding.tag().toLowerCase(Locale.ROOT);
                boolean alreadyMentioned = combinedRawHighlights.contains(tagLower)
                        || (tagLower.contains("valproato") && combinedRawHighlights.contains("lamotrigina"))
                        || (tagLower.contains("lítio") && combinedRawHighlights.contains("lítio"))
                        || (tagLower.contains("imao") && combinedRawHighlights.contains("serotonin"));
                if (!alreadyMentioned) {
                    highlights.add(finding.tag() + ": " + finding.detail());
                }
            }
        }
        for (String h : raw.clinicalHighlights()) {
            if (highlights.size() >= 5) break;
            String softened = softenImperatives(h);
            if (!softened.isBlank()) {
                highlights.add(softened);
            }
        }

        // Garante ao menos uma sugestão laboratorial/clínica crítica da classe quando aplicável
        List<String> monitoring = new ArrayList<>();
        for (String m : raw.monitoringSuggestions()) {
            if (monitoring.size() >= 4) break;
            String softened = softenImperatives(m);
            if (!softened.isBlank()) {
                monitoring.add(softened);
            }
        }
        if (monitoring.size() < 4 && !grounding.suggestedLabsAndMonitoring().isEmpty()) {
            String joinedMon = String.join(" ", monitoring).toLowerCase(Locale.ROOT);
            for (String lab : grounding.suggestedLabsAndMonitoring()) {
                if (monitoring.size() >= 5) break;
                String keyToken = extractLabKeyToken(lab);
                if (!joinedMon.contains(keyToken)) {
                    monitoring.add(lab);
                    joinedMon = joinedMon + " " + lab.toLowerCase(Locale.ROOT);
                }
            }
        }

        List<String> questions = raw.questionsForConsultation() != null
                ? raw.questionsForConsultation().stream()
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .limit(3)
                .toList()
                : List.of();

        Set<String> mergedEvidence = new LinkedHashSet<>(grounding.evidenceTags());
        if (raw.evidenceBasis() != null) {
            for (String tag : raw.evidenceBasis()) {
                if (mergedEvidence.size() >= 6) break;
                if (tag != null && !tag.isBlank()) {
                    mergedEvidence.add(tag.trim());
                }
            }
        }

        String trendText = raw.longitudinalTrend();
        if ((trendText == null || trendText.isBlank()) && longitudinal != null && longitudinal.totalRecentDoses() > 0) {
            List<String> trendParts = new ArrayList<>();
            if (longitudinal.treatmentPhase() != null) trendParts.add(longitudinal.treatmentPhase());
            if (longitudinal.doseChangeSummary() != null) trendParts.add(longitudinal.doseChangeSummary());
            if (longitudinal.clinicalTrendSummary() != null) trendParts.add(longitudinal.clinicalTrendSummary());
            trendText = String.join(". ", trendParts);
        }

        String confidence = longitudinal != null ? longitudinal.dataConfidence() : "media";

        return new AiDosageAnalysisResponse(
                safeSummary,
                highlights,
                monitoring,
                raw.model(),
                AiDosageAnalysisService.CLINICAL_DISCLAIMER,
                raw.generatedAt(),
                effectiveTriage,
                confidence,
                safeRationale,
                trendText,
                questions,
                new ArrayList<>(mergedEvidence),
                cached,
                latencyMs
        );
    }

    private static String softenImperatives(String text) {
        if (text == null) return "";
        return IMPERATIVE_PRESCRIPTION.matcher(text.trim())
                .replaceAll("considerar avaliar com o prescritor ajuste de $2");
    }

    private static String extractLabKeyToken(String lab) {
        String lower = lab.toLowerCase(Locale.ROOT);
        if (lower.contains("qtc") || lower.contains("ecg")) return "qtc";
        if (lower.contains("litemia")) return "litemia";
        if (lower.contains("pressão arterial") || lower.contains("(pa)")) return "pressão";
        if (lower.contains("metabólico") || lower.contains("glicemia")) return "glicemia";
        if (lower.contains("transaminases")) return "transaminases";
        if (lower.contains("phq-9")) return "phq-9";
        return lower.substring(0, Math.min(12, lower.length()));
    }
}
