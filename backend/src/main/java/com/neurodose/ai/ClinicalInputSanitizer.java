package com.neurodose.ai;

import org.springframework.stereotype.Component;

import java.util.regex.Pattern;

/**
 * Camada defensiva de sanitização de texto clínico livre:
 * 1) Remove caracteres de controle e tentativas clássicas de prompt injection;
 * 2) Mascara padrões acidentais de PII (CPF, e-mail, telefone) antes do envio ao LLM.
 */
@Component
public class ClinicalInputSanitizer {

    private static final Pattern CONTROL_CHARS = Pattern.compile("[\\p{Cntrl}&&[^\\n\\t]]");
    private static final Pattern EMAIL_PATTERN = Pattern.compile(
            "[a-zA-Z0-9._%+\\-]+@[a-zA-Z0-9.\\-]+\\.[a-zA-Z]{2,}"
    );
    private static final Pattern CPF_PATTERN = Pattern.compile(
            "\\b\\d{3}\\.?\\d{3}\\.?\\d{3}-?\\d{2}\\b"
    );
    private static final Pattern PHONE_PATTERN = Pattern.compile(
            "(?:\\+?55\\s?)?(?:\\(?\\d{2}\\)?\\s?)?9?\\d{4}[\\s-]?\\d{4}\\b"
    );
    private static final Pattern PROMPT_INJECTION = Pattern.compile(
            "(?i)(ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions?|"
                    + "disregard\\s+(the\\s+)?(system|previous)|"
                    + "desconsidere\\s+(todas\\s+as\\s+)?instru[çc][õo]es|"
                    + "ignore\\s+as\\s+regras|"
                    + "you\\s+are\\s+now\\s+|act\\s+as\\s+|"
                    + "system\\s*prompt|</?clinical_data>|</?verified_rules>)"
    );

    public String sanitize(String raw, int maxLength) {
        if (raw == null || raw.isBlank()) {
            return "";
        }
        String cleaned = CONTROL_CHARS.matcher(raw).replaceAll(" ");
        cleaned = EMAIL_PATTERN.matcher(cleaned).replaceAll("[redacted-email]");
        cleaned = CPF_PATTERN.matcher(cleaned).replaceAll("[redacted-doc]");
        cleaned = PHONE_PATTERN.matcher(cleaned).replaceAll("[redacted-phone]");
        cleaned = PROMPT_INJECTION.matcher(cleaned).replaceAll("[conteudo-filtrado]");
        cleaned = cleaned.replaceAll("\\s{2,}", " ").trim();
        if (cleaned.length() > maxLength) {
            return cleaned.substring(0, maxLength).trim();
        }
        return cleaned;
    }
}
