package com.neurodose.ai;

import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisRequest;
import com.neurodose.ai.AiDosageDtos.DeterministicSummaryPayload;
import com.neurodose.ai.AiDosageDtos.SubjectiveStatePayload;
import com.neurodose.ai.LongitudinalContextAggregator.LongitudinalSummary;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Motor Determinístico de Regras Clínicas em Neuropsiquiatria (Grounding Farmacológico).
 * Executa ANTES do LLM para garantir piso de triagem (Deterministic Floor) e fornecer
 * fatos farmacocinéticos/farmacodinâmicos verificados (CYP450/UGT, QTc, carga serotoninérgica,
 * Critérios de Beers em idosos, alerta FDA <25 anos, limiar convulsivo e exames de monitoramento).
 */
@Component
public class NeuroPsychRulesEngine {

    public static final String TRIAGE_ROTINA = "rotina";
    public static final String TRIAGE_ATENCAO = "atencao";
    public static final String TRIAGE_PRIORITARIO = "prioritario";

    public record ClinicalRuleFinding(
            String severity, // rotina | atencao | prioritario
            String tag,
            String detail
    ) {}

    public record ClinicalGroundingReport(
            String minimumTriageLevel,
            List<ClinicalRuleFinding> findings,
            List<String> suggestedLabsAndMonitoring,
            List<String> evidenceTags
    ) {}

    public ClinicalGroundingReport evaluate(AiDosageAnalysisRequest req, LongitudinalSummary longitudinal) {
        List<ClinicalRuleFinding> findings = new ArrayList<>();
        Set<String> labs = new LinkedHashSet<>();
        Set<String> tags = new LinkedHashSet<>();

        String primaryMed = normalize(req.medicationName() + " " + safe(req.activeIngredient()) + " " + safe(req.therapeuticClass()));
        List<String> allMedsRaw = new ArrayList<>();
        allMedsRaw.add(primaryMed);
        if (req.activeMedications() != null) {
            for (String m : req.activeMedications()) {
                if (m != null && !m.isBlank()) {
                    allMedsRaw.add(normalize(m));
                }
            }
        }
        String allMedsJoined = String.join(" | ", allMedsRaw);
        Double doseVal = parseDoubleSafe(req.doseAmount());
        Integer age = req.patientAge();

        // 1) Respeita alertas críticos já vindos do motor determinístico do frontend (ex.: alergia / interação grave)
        DeterministicSummaryPayload det = req.deterministicSummary();
        if (det != null && det.riskHighlights() != null) {
            for (String risk : det.riskHighlights()) {
                String lower = normalize(risk);
                if (lower.contains("[alto]") || lower.contains("alergia") || lower.contains("grave")) {
                    findings.add(new ClinicalRuleFinding(
                            TRIAGE_PRIORITARIO,
                            "Alerta determinístico crítico",
                            risk
                    ));
                    tags.add("Piso determinístico alto");
                }
            }
        }

        // 2) Interações Farmacocinéticas (CYP450 / UGT) críticas em neuropsiquiatria
        boolean hasValproate = containsAny(allMedsJoined, "valproat", "divalproat", "depakote", "depakene");
        boolean hasLamotrigine = containsAny(allMedsJoined, "lamotrigin");
        if (hasValproate && hasLamotrigine) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_PRIORITARIO,
                    "UGT: Valproato + Lamotrigina",
                    "Valproato inibe a glicuronidação (UGT1A4) da lamotrigina, dobrando níveis séricos e elevando risco de rash grave / Síndrome de Stevens-Johnson. Exige titulação ultralentificada e vigilância dermatológica."
            ));
            tags.add("Interação UGT (Valproato+Lamotrigina)");
        }

        boolean hasLithium = containsAny(allMedsJoined, "litio", "lítio", "carbolitium");
        boolean hasNsaidOrAcei = containsAny(allMedsJoined, "ibuprofen", "diclofenac", "naproxen", "cetoprofen", "nimesulid", "meloxicam", "aine", "losartan", "enalapril", "captopril", "hidroclorotiazid");
        if (hasLithium && hasNsaidOrAcei) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_PRIORITARIO,
                    "Toxicidade por Lítio",
                    "Associação de lítio com AINE/anti-hipertensivo reduz clearance renal de lítio e eleva risco de intoxicação lítica (tremor grosseiro, ataxia, confusão)."
            ));
            labs.add("Dosar litemia sérica, creatinina/TFG e eletrólitos prioritariamente");
            tags.add("Interação renal com Lítio");
        }

        boolean hasCyp2d6Inhibitor = containsAny(allMedsJoined, "fluoxetin", "paroxetin", "bupropion");
        boolean hasCyp2d6Substrate = containsAny(allMedsJoined, "venlafaxin", "risperidon", "aripiprazol", "amitriptilin", "nortriptilin", "clomipramin", "haloperidol", "atomoxetin");
        if (hasCyp2d6Inhibitor && hasCyp2d6Substrate) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "CYP2D6: Inibição enzimática",
                    "Co-administração de inibidor forte de CYP2D6 (fluoxetina/paroxetina/bupropiona) com substrato neuropsiquiátrico pode elevar exposição sérica e efeitos adversos."
            ));
            tags.add("Interação CYP2D6");
        }

        boolean hasCarbamazepine = containsAny(allMedsJoined, "carbamazepin", "tegretol");
        boolean hasCyp3a4Substrate = containsAny(allMedsJoined, "quetiapin", "lamotrigin", "clonazepam", "alprazolam", "aripiprazol", "lurasidon", "risperidon");
        if (hasCarbamazepine && hasCyp3a4Substrate) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "CYP3A4: Indução enzimática",
                    "Carbamazepina é forte indutor enzimático (CYP3A4/UGT) e pode reduzir significativamente os níveis séricos e a eficácia de antipsicóticos, benzodiazepínicos e lamotrigina."
            ));
            tags.add("Indução CYP3A4");
        }

        // 3) Carga Serotoninérgica Cumulativa
        int serotonergicCount = countDistinctMatches(allMedsRaw,
                List.of("sertralin", "fluoxetin", "paroxetin", "escitalopram", "citalopram", "fluvoxamin", "isrs"),
                List.of("venlafaxin", "duloxetin", "desvenlafaxin", "irsn"),
                List.of("tramadol"),
                List.of("sumatriptan", "rizatriptan", "zolmitriptan", "triptan"),
                List.of("litio", "lítio"),
                List.of("amitriptilin", "clomipramin", "imipramin"),
                List.of("trazodon", "mirtazapin", "buspiron")
        );
        boolean hasImao = containsAny(allMedsJoined, "imao", "tranilcipromin", "fenelzin", "selegilin", "moclobemid", "linezolid");
        if (hasImao && serotonergicCount >= 1) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_PRIORITARIO,
                    "Síndrome Serotoninérgica (IMAO)",
                    "Combinação de IMAO com agente serotoninérgico possui contraindicação formal pelo risco potencialmente fatal de síndrome serotoninérgica."
            ));
            tags.add("Contraindicação IMAO + Serotoninérgico");
        } else if (serotonergicCount >= 2) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "Carga Serotoninérgica Cumulativa",
                    "Presença de " + serotonergicCount + " agentes com atividade serotoninérgica. Monitorar sinais precoces de toxicidade (mioclonia, hiperreflexia, diaforese, agitação)."
            ));
            tags.add("Carga serotoninérgica (" + serotonergicCount + " agentes)");
        }

        // 4) Risco de Prolongamento de QTc
        int qtcAgents = countDistinctMatches(allMedsRaw,
                List.of("citalopram"),
                List.of("escitalopram"),
                List.of("haloperidol"),
                List.of("quetiapin"),
                List.of("ziprasidon"),
                List.of("amitriptilin", "clomipramin", "nortriptilin"),
                List.of("clozapin", "clorpromazin")
        );
        boolean citalopramHighDose = containsAny(primaryMed, "citalopram") && doseVal != null
                && ((age != null && age >= 60 && doseVal > 20.0) || doseVal > 40.0);
        if (citalopramHighDose || qtcAgents >= 2) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "Vigilância de Intervalo QTc",
                    citalopramHighDose
                            ? "Dose de citalopram acima do limite recomendado para segurança de QTc (" + (age != null && age >= 60 ? "20mg em ≥60 anos" : "40mg/dia") + ")."
                            : "Associação de " + qtcAgents + " fármacos com potencial de prolongamento do intervalo QTc."
            ));
            labs.add("Considerar ECG com medida de QTc e dosagem de K+/Mg2+");
            tags.add("Risco QTc");
        }

        // 5) Limiar Convulsivo (Bupropiona / Clozapina)
        boolean hasBupropion = containsAny(allMedsJoined, "bupropion");
        boolean hasStimulantOrTramadol = containsAny(allMedsJoined, "metilfenidat", "lisdexanfetamin", "anfetamin", "ritalina", "venvanse", "tramadol");
        if (hasBupropion && ((doseVal != null && containsAny(primaryMed, "bupropion") && doseVal > 300.0) || hasStimulantOrTramadol)) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "Redução do Limiar Convulsivo",
                    "Bupropiona em dose elevada (>300mg) ou combinada com estimulante/tramadol reduz limiar convulsivo; avaliar antecedentes de crises e transtornos alimentares."
            ));
            tags.add("Limiar convulsivo");
        }

        // 6) Regras Populacionais: Idoso ≥ 65 anos (Critérios de Beers) & Jovem < 25 anos (FDA Black Box)
        boolean isBenzo = containsAny(primaryMed, "benzo", "clonazepam", "alprazolam", "diazepam", "lorazepam", "bromazepam", "rivotril");
        boolean isAnticholinergic = containsAny(primaryMed, "amitriptilin", "nortriptilin", "clomipramin", "biperiden", "prometazin", "olanzapin", "clozapin");
        if (age != null && age >= 65 && (isBenzo || isAnticholinergic)) {
            findings.add(new ClinicalRuleFinding(
                    TRIAGE_ATENCAO,
                    "Critérios de Beers (≥ 65 anos)",
                    "Uso de benzodiazepínico ou fármaco com carga anticolinérgica em paciente idoso (" + age + " anos) aumenta risco de quedas, sedação prolongada e comprometimento cognitivo/delirium."
            ));
            tags.add("Critérios de Beers (≥65a)");
        }

        boolean isAntidepressant = containsAny(primaryMed, "isrs", "irsn", "sertralin", "fluoxetin", "paroxetin", "escitalopram", "citalopram", "venlafaxin", "duloxetin", "desvenlafaxin");
        boolean isEarlyPhase = longitudinal == null || longitudinal.estimatedDaysOnMedication() == null || longitudinal.estimatedDaysOnMedication() <= 28;
        if (age != null && age < 25 && isAntidepressant && isEarlyPhase) {
            SubjectiveStatePayload st = req.subjectiveState();
            boolean highDistress = st != null && ((st.phq2Score() != null && st.phq2Score() >= 3) || (st.mood() != null && st.mood() <= 2));
            findings.add(new ClinicalRuleFinding(
                    highDistress ? TRIAGE_PRIORITARIO : TRIAGE_ATENCAO,
                    "Vigilância em Jovens (< 25 anos)",
                    "Início/titulação de antidepressivo em paciente jovem (" + age + " anos) exige monitoramento próximo de ativação comportamental, agitação e ideação suicida nas primeiras 4 semanas."
            ));
            tags.add("Vigilância antidepressivo <25a");
        }

        // 7) Monitoramento Laboratorial/Clínico por Classe Terapêutica
        if (containsAny(primaryMed, "irsn", "venlafaxin", "duloxetin", "desvenlafaxin")) {
            labs.add("Monitorar pressão arterial (PA) e frequência cardíaca — efeito noradrenérgico dose-dependente");
            tags.add("Classe IRSN (PA/FC)");
        }
        if (containsAny(primaryMed, "metilfenidat", "lisdexanfetamin", "anfetamin", "estimulante", "ritalina", "venvanse")) {
            labs.add("Acompanhar PA, FC, apetite/peso e latência de sono");
            tags.add("Psicoestimulante (CV/Sono)");
        }
        if (containsAny(primaryMed, "quetiapin", "olanzapin", "risperidon", "clozapin", "aripiprazol", "antipsicot", "antipsicót")) {
            labs.add("Acompanhar perfil metabólico (glicemia jejum/HbA1c, perfil lipídico, peso) e sinais extrapiramidais");
            tags.add("Antipsicótico (Metabólico)");
        }
        if (hasLithium) {
            labs.add("Acompanhar litemia (vale 12h), função renal (creatinina/TFG) e função tireoidiana (TSH)");
            tags.add("Monitoramento de Lítio");
        }
        if (hasValproate || hasCarbamazepine) {
            labs.add("Acompanhar transaminases (TGO/TGP), hemograma com plaquetas e nível sérico quando indicado");
            tags.add("Estabilizador (Hepático/Hematológico)");
        }

        // 8) Regras Longitudinais (Titulação rápida / Latência terapêutica / Escalas)
        if (longitudinal != null) {
            if (longitudinal.rapidTitration()) {
                findings.add(new ClinicalRuleFinding(
                        TRIAGE_ATENCAO,
                        "Titulação Rápida Detectada",
                        longitudinal.doseChangeSummary() + ". Intensificar vigilância de tolerabilidade e efeitos adversos agudos."
                ));
                tags.add("Titulação rápida");
            }
            if (longitudinal.estimatedDaysOnMedication() != null && longitudinal.estimatedDaysOnMedication() < 14 && isAntidepressant) {
                tags.add("Latência < 14 dias");
            }
            if (!longitudinal.recurringSideEffects().isEmpty()) {
                findings.add(new ClinicalRuleFinding(
                        TRIAGE_ATENCAO,
                        "Efeito Adverso Recorrente",
                        "Sintoma(s) repetido(s) no histórico recente: " + String.join(", ", longitudinal.recurringSideEffects()) + "."
                ));
                tags.add("Efeito adverso recorrente");
            }
        }

        // 9) Detecção de possível uso off-label relevante para contextualização
        String condAndInd = normalize(safe(req.clinicalCondition()) + " " + safe(req.indication()));
        if (containsAny(primaryMed, "venlafaxin", "duloxetin", "desvenlafaxin", "sertralin", "escitalopram")
                && containsAny(condAndInd, "tdah", "deficit de atencao", "déficit de atenção")) {
            tags.add("Contexto off-label (TDAH)");
        }

        // Escalas clínicas elevadas reforçam piso de atenção
        SubjectiveStatePayload st = req.subjectiveState();
        if (st != null) {
            if ((st.phq2Score() != null && st.phq2Score() >= 5)
                    || (st.gad2Score() != null && st.gad2Score() >= 5)
                    || (st.cgiSeverity() != null && st.cgiSeverity() >= 6)) {
                findings.add(new ClinicalRuleFinding(
                        TRIAGE_PRIORITARIO,
                        "Escore Clínico Elevado",
                        "Escalas padronizadas indicam alta carga sintomática atual; considerar aplicação completa de PHQ-9/GAD-7 e reavaliação precoce."
                ));
                labs.add("Aplicar escala completa (PHQ-9 / GAD-7) e documentar plano de segurança");
                tags.add("Escala clínica elevada");
            } else if ((st.phq2Score() != null && st.phq2Score() >= 3)
                    || (st.gad2Score() != null && st.gad2Score() >= 3)
                    || (st.cgiSeverity() != null && st.cgiSeverity() >= 5)) {
                labs.add("Considerar aplicação complementar de PHQ-9 / GAD-7 na próxima consulta");
                tags.add("Rastreio positivo PHQ-2/GAD-2");
            }
        }

        String minTriage = TRIAGE_ROTINA;
        for (ClinicalRuleFinding f : findings) {
            minTriage = maxTriage(minTriage, f.severity());
        }

        if (tags.isEmpty()) {
            tags.add("Faixa posológica verificada");
        }

        return new ClinicalGroundingReport(
                minTriage,
                findings,
                new ArrayList<>(labs),
                new ArrayList<>(tags)
        );
    }

    public static String maxTriage(String a, String b) {
        return triageRank(a) >= triageRank(b) ? normalizeTriage(a) : normalizeTriage(b);
    }

    public static int triageRank(String level) {
        String norm = normalizeTriage(level);
        return switch (norm) {
            case TRIAGE_PRIORITARIO -> 3;
            case TRIAGE_ATENCAO -> 2;
            default -> 1;
        };
    }

    public static String normalizeTriage(String level) {
        if (level == null) return TRIAGE_ROTINA;
        String lower = level.trim().toLowerCase(Locale.ROOT);
        if (lower.startsWith("priorit") || lower.equals("alto") || lower.equals("high")) {
            return TRIAGE_PRIORITARIO;
        }
        if (lower.startsWith("atenc") || lower.startsWith("atenç") || lower.equals("medio") || lower.equals("médio")) {
            return TRIAGE_ATENCAO;
        }
        return TRIAGE_ROTINA;
    }

    private static boolean containsAny(String haystack, String... needles) {
        for (String n : needles) {
            if (haystack.contains(n)) return true;
        }
        return false;
    }

    @SafeVarargs
    private static int countDistinctMatches(List<String> meds, List<String>... groups) {
        int matched = 0;
        for (List<String> group : groups) {
            boolean found = meds.stream().anyMatch(m -> group.stream().anyMatch(m::contains));
            if (found) matched++;
        }
        return matched;
    }

    private static String normalize(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).trim();
    }

    private static String safe(String s) {
        return s == null ? "" : s;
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
}
