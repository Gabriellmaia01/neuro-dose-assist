package com.neurodose.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(
        boolean enabled,
        String baseUrl,
        String apiKey,
        String model,
        String fallbackModels,
        int timeoutMs,
        int maxTokens,
        String siteUrl,
        String siteName
) {
    public String resolvedBaseUrl() {
        String raw = (baseUrl == null || baseUrl.isBlank()) ? "https://openrouter.ai/api/v1" : baseUrl.trim();
        return raw.replaceAll("/+$", "");
    }

    public String resolvedModel() {
        return (model == null || model.isBlank()) ? "nvidia/nemotron-3.5-lightning:free" : model.trim();
    }

    public List<String> resolvedCandidateModels() {
        Set<String> models = new LinkedHashSet<>();
        models.add(resolvedModel());
        if (fallbackModels != null && !fallbackModels.isBlank()) {
            for (String item : fallbackModels.split(",")) {
                String trimmed = item.trim();
                if (!trimmed.isEmpty()) {
                    models.add(trimmed);
                }
            }
        }
        return new ArrayList<>(models);
    }

    public int resolvedTimeoutMs() {
        return timeoutMs > 0 ? timeoutMs : 20_000;
    }

    public int resolvedMaxTokens() {
        return maxTokens > 0 ? Math.min(maxTokens, 2500) : 1200;
    }
}
