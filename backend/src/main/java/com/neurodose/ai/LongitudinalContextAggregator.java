package com.neurodose.ai;

import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisRequest;
import com.neurodose.ai.AiDosageDtos.RecentDosePoint;
import com.neurodose.ai.AiDosageDtos.SubjectiveStatePayload;
import com.neurodose.dose.DoseRecordEntity;
import com.neurodose.dose.DoseRecordRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Agrega até 10 registros recentes do paciente (MongoDB ou fallback anonimizado do request)
 * para extrair fase terapêutica, velocidade de titulação, tendências clínicas e efeitos recorrentes.
 */
@Component
public class LongitudinalContextAggregator {

    private final DoseRecordRepository doseRepository;
    private final ClinicalInputSanitizer sanitizer;

    public LongitudinalContextAggregator(
            DoseRecordRepository doseRepository,
            ClinicalInputSanitizer sanitizer
    ) {
        this.doseRepository = doseRepository;
        this.sanitizer = sanitizer;
    }

    public record LongitudinalSummary(
            int totalRecentDoses,
            int sameMedicationDoses,
            Integer estimatedDaysOnMedication,
            String treatmentPhase,
            String doseChangeSummary,
            boolean rapidTitration,
            String clinicalTrendSummary,
            List<String> recurringSideEffects,
            String dataConfidence
    ) {}

    public LongitudinalSummary aggregate(String workspaceId, AiDosageAnalysisRequest req) {
        List<RecentDosePoint> points = resolveHistoryPoints(workspaceId, req);

        if (points.isEmpty()) {
            String confidence = computeConfidence(req, 0);
            return new LongitudinalSummary(
                    0,
                    0,
                    null,
                    "Sem histórico anterior cadastrado (avaliação pontual)",
                    null,
                    false,
                    null,
                    List.of(),
                    confidence
            );
        }

        List<RecentDosePoint> sorted = points.stream()
                .sorted(Comparator.comparingInt(p -> p.daysAgo() != null ? Math.max(0, p.daysAgo()) : 0))
                .toList();

        List<RecentDosePoint> sameMed = sorted.stream()
                .filter(p -> Boolean.TRUE.equals(p.sameMedication()))
                .toList();

        Integer daysOnMed = sameMed.stream()
                .map(RecentDosePoint::daysAgo)
                .filter(d -> d != null && d >= 0)
                .max(Integer::compareTo)
                .orElse(null);

        String phase;
        if (daysOnMed == null) {
            phase = "Início recente no fármaco atual (primeiro registro identificado)";
        } else if (daysOnMed < 14) {
            phase = "Fase inicial / adaptação (" + daysOnMed + " dias no fármaco atual — latência terapêutica esperada)";
        } else if (daysOnMed <= 42) {
            phase = "Janela de avaliação de resposta (" + daysOnMed + " dias no fármaco atual)";
        } else {
            phase = "Fase de manutenção (" + daysOnMed + " dias no fármaco atual)";
        }

        // Delta de titulação comparando dose atual com última dose anterior do mesmo medicamento
        Double currentDose = parseDoubleSafe(req.doseAmount());
        String doseChangeSummary = null;
        boolean rapidTitration = false;
        if (currentDose != null && currentDose > 0 && !sameMed.isEmpty()) {
            RecentDosePoint previous = sameMed.get(0);
            Double prevDose = parseDoubleSafe(previous.doseAmount());
            if (prevDose != null && prevDose > 0) {
                double diff = currentDose - prevDose;
                double pct = (diff / prevDose) * 100.0;
                int gapDays = previous.daysAgo() != null ? previous.daysAgo() : 0;
                if (Math.abs(diff) > 0.001) {
                    String dir = diff > 0 ? "aumento" : "redução";
                    doseChangeSummary = String.format(
                            Locale.US,
                            "Mudança de dose detectada: %.1f → %.1f %s (%s de %.0f%% em %d dia(s))",
                            prevDose,
                            currentDose,
                            req.unit() != null ? req.unit() : "mg",
                            dir,
                            Math.abs(pct),
                            gapDays
                    );
                    if (pct >= 50.0 && gapDays <= 7) {
                        rapidTitration = true;
                    }
                } else {
                    doseChangeSummary = String.format(
                            Locale.US,
                            "Dose mantida estável em %.1f %s nos últimos %d registro(s) do mesmo fármaco",
                            currentDose,
                            req.unit() != null ? req.unit() : "mg",
                            sameMed.size()
                    );
                }
            }
        }

        // Tendência de humor, sono e escalas comparando registro atual vs média dos registros anteriores
        String trendSummary = buildTrendSummary(req.subjectiveState(), sorted);
        List<String> recurringEffects = detectRecurringEffects(req.subjectiveState(), sorted);
        String confidence = computeConfidence(req, sorted.size());

        return new LongitudinalSummary(
                sorted.size(),
                sameMed.size(),
                daysOnMed,
                phase,
                doseChangeSummary,
                rapidTitration,
                trendSummary,
                recurringEffects,
                confidence
        );
    }

    private List<RecentDosePoint> resolveHistoryPoints(String workspaceId, AiDosageAnalysisRequest req) {
        // 1) Tenta buscar do MongoDB quando patientId interno está disponível
        if (workspaceId != null && !workspaceId.isBlank()
                && req.patientId() != null && !req.patientId().isBlank()) {
            List<DoseRecordEntity> rows = doseRepository
                    .findByWorkspaceOwnerIdAndPatientIdOrderByDoseTimestampDesc(
                            workspaceId,
                            req.patientId().trim(),
                            PageRequest.of(0, 10)
                    );
            if (!rows.isEmpty()) {
                Instant now = Instant.now();
                List<RecentDosePoint> converted = new ArrayList<>();
                // Ignora o primeiro registro se for idêntico ao que acabou de ser salvo nos últimos 2 minutos
                for (DoseRecordEntity row : rows) {
                    Instant ts = parseInstantSafe(row.doseTimestamp);
                    if (ts != null && Duration.between(ts, now).abs().toSeconds() < 120
                            && req.medicationId() != null
                            && req.medicationId().equals(row.medicationId)
                            && req.doseAmount() != null
                            && req.doseAmount().equals(row.doseAmount)) {
                        continue;
                    }
                    int daysAgo = ts != null ? (int) Math.max(0, Duration.between(ts, now).toDays()) : 0;
                    boolean sameMed = req.medicationId() != null && !req.medicationId().isBlank()
                            && req.medicationId().equals(row.medicationId);
                    Map<String, Object> st = row.subjectiveState != null ? row.subjectiveState : Map.of();
                    converted.add(new RecentDosePoint(
                            daysAgo,
                            row.doseAmount,
                            sameMed,
                            asInteger(st.get("mood")),
                            asInteger(st.get("energy")),
                            asInteger(st.get("sleep")),
                            asInteger(st.get("phq2Score")),
                            asInteger(st.get("gad2Score")),
                            asInteger(st.get("cgiSeverity")),
                            st.get("effects") != null ? sanitizer.sanitize(String.valueOf(st.get("effects")), 160) : null
                    ));
                }
                if (!converted.isEmpty()) {
                    return converted;
                }
            }
        }

        // 2) Fallback: usa recentHistory anonimizado enviado pelo frontend (ex.: modo Firebase)
        if (req.recentHistory() != null && !req.recentHistory().isEmpty()) {
            return req.recentHistory();
        }
        return List.of();
    }

    private String buildTrendSummary(SubjectiveStatePayload current, List<RecentDosePoint> history) {
        if (current == null || history.isEmpty()) {
            return null;
        }
        List<String> parts = new ArrayList<>();

        Double avgMood = averageOf(history.stream().map(RecentDosePoint::mood).toList());
        if (current.mood() != null && avgMood != null) {
            double delta = current.mood() - avgMood;
            parts.add(String.format(Locale.US, "Humor %s (atual %d/5 vs média prévia %.1f/5)",
                    describeDelta(delta, 0.4, true), current.mood(), avgMood));
        }

        Double avgSleep = averageOf(history.stream().map(RecentDosePoint::sleep).toList());
        if (current.sleep() != null && avgSleep != null) {
            double delta = current.sleep() - avgSleep;
            parts.add(String.format(Locale.US, "Sono %s (atual %d/10 vs média prévia %.1f/10)",
                    describeDelta(delta, 0.8, true), current.sleep(), avgSleep));
        }

        Double avgPhq2 = averageOf(history.stream().map(RecentDosePoint::phq2Score).toList());
        if (current.phq2Score() != null && avgPhq2 != null) {
            double delta = current.phq2Score() - avgPhq2;
            parts.add(String.format(Locale.US, "PHQ-2 %s (atual %d vs média prévia %.1f)",
                    describeDelta(delta, 0.5, false), current.phq2Score(), avgPhq2));
        }

        Double avgGad2 = averageOf(history.stream().map(RecentDosePoint::gad2Score).toList());
        if (current.gad2Score() != null && avgGad2 != null) {
            double delta = current.gad2Score() - avgGad2;
            parts.add(String.format(Locale.US, "GAD-2 %s (atual %d vs média prévia %.1f)",
                    describeDelta(delta, 0.5, false), current.gad2Score(), avgGad2));
        }

        Double avgCgi = averageOf(history.stream().map(RecentDosePoint::cgiSeverity).toList());
        if (current.cgiSeverity() != null && avgCgi != null) {
            double delta = current.cgiSeverity() - avgCgi;
            parts.add(String.format(Locale.US, "CGI-S %s (atual %d/7 vs média prévia %.1f/7)",
                    describeDelta(delta, 0.5, false), current.cgiSeverity(), avgCgi));
        }

        return parts.isEmpty() ? null : String.join("; ", parts);
    }

    private List<String> detectRecurringEffects(SubjectiveStatePayload current, List<RecentDosePoint> history) {
        Map<String, String> symptomKeywords = new LinkedHashMap<>();
        symptomKeywords.put("insônia", "insônia|insonia|sem dormir|dificuldade para dormir");
        symptomKeywords.put("sonolência", "sonol[êe]ncia|sono excessivo|seda[çc][ãa]o");
        symptomKeywords.put("náusea", "n[áa]usea|enjoo|v[ôo]mito");
        symptomKeywords.put("cefaleia", "cefaleia|dor de cabe[çc]a");
        symptomKeywords.put("tontura", "tontura|vertigem|hipotens");
        symptomKeywords.put("ansiedade/agitação", "ansiedade|agita[çc][ãa]o|inquieta[çc][ãa]o|acatisia");
        symptomKeywords.put("tremor/taquicardia", "tremor|taquicardia|palpita[çc][ãa]o");
        symptomKeywords.put("boca seca/constipação", "boca seca|constipa[çc][ãa]o|vis[ãa]o turva");

        List<String> allTexts = new ArrayList<>();
        if (current != null && current.effects() != null && !current.effects().isBlank()) {
            allTexts.add(current.effects().toLowerCase(Locale.ROOT));
        }
        for (RecentDosePoint pt : history) {
            if (pt.effects() != null && !pt.effects().isBlank()) {
                allTexts.add(pt.effects().toLowerCase(Locale.ROOT));
            }
        }

        List<String> recurring = new ArrayList<>();
        for (Map.Entry<String, String> entry : symptomKeywords.entrySet()) {
            long count = allTexts.stream()
                    .filter(txt -> txt.matches(".*(" + entry.getValue() + ").*"))
                    .count();
            if (count >= 2) {
                recurring.add(entry.getKey() + " (" + count + " registros)");
            }
        }
        return recurring;
    }

    private String computeConfidence(AiDosageAnalysisRequest req, int historyCount) {
        int score = 0;
        if (req.patientAge() != null) score++;
        if (req.clinicalCondition() != null && !req.clinicalCondition().isBlank()) score++;
        if (req.subjectiveState() != null && (req.subjectiveState().phq2Score() != null
                || req.subjectiveState().gad2Score() != null
                || req.subjectiveState().cgiSeverity() != null)) {
            score += 2;
        }
        if (historyCount >= 3) {
            score += 2;
        } else if (historyCount >= 1) {
            score += 1;
        }
        if (score >= 4) return "alta";
        if (score >= 2) return "media";
        return "baixa";
    }

    private static String describeDelta(double delta, double threshold, boolean higherIsBetter) {
        if (Math.abs(delta) < threshold) return "estável";
        boolean improved = higherIsBetter ? delta > 0 : delta < 0;
        return improved ? "em melhora" : "em piora";
    }

    private static Double averageOf(List<Integer> values) {
        long count = 0;
        double sum = 0;
        for (Integer v : values) {
            if (v != null) {
                sum += v;
                count++;
            }
        }
        return count == 0 ? null : sum / count;
    }

    private static Double parseDoubleSafe(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            String normalized = raw.replace(",", ".").replaceAll("[^0-9.]", "");
            return normalized.isBlank() ? null : Double.parseDouble(normalized);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static Instant parseInstantSafe(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return Instant.parse(raw.trim());
        } catch (Exception ex) {
            return null;
        }
    }

    private static Integer asInteger(Object val) {
        if (val instanceof Number n) return n.intValue();
        if (val instanceof String s && !s.isBlank()) {
            try {
                return Integer.parseInt(s.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }
}
