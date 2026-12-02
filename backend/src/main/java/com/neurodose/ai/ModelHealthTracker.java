package com.neurodose.ai;

import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Circuit Breaker leve por modelo de IA.
 * Quando um modelo retorna 429/503, entra em cooldown temporário para evitar
 * desperdiçar latência repetindo chamadas em endpoints congestionados.
 */
@Component
public class ModelHealthTracker {

    private static final long DEFAULT_COOLDOWN_MS = 90_000L;

    private final Map<String, Long> cooldownUntilMs = new ConcurrentHashMap<>();
    private final Clock clock;
    private final long cooldownMs;

    public ModelHealthTracker() {
        this(Clock.systemUTC(), DEFAULT_COOLDOWN_MS);
    }

    ModelHealthTracker(Clock clock, long cooldownMs) {
        this.clock = clock;
        this.cooldownMs = cooldownMs;
    }

    public void recordFailure(String modelName) {
        if (modelName == null || modelName.isBlank()) return;
        cooldownUntilMs.put(modelName, clock.millis() + cooldownMs);
    }

    public void recordSuccess(String modelName) {
        if (modelName == null || modelName.isBlank()) return;
        cooldownUntilMs.remove(modelName);
    }

    public boolean isInCooldown(String modelName) {
        Long until = cooldownUntilMs.get(modelName);
        if (until == null) return false;
        if (clock.millis() >= until) {
            cooldownUntilMs.remove(modelName);
            return false;
        }
        return true;
    }

    /**
     * Ordena os candidatos priorizando modelos saudáveis; se todos estiverem em cooldown,
     * retorna os candidatos ordenados pelo cooldown mais próximo de expirar (half-open).
     */
    public List<String> prioritizeHealthy(List<String> candidates) {
        List<String> healthy = new ArrayList<>();
        List<String> cooling = new ArrayList<>();
        for (String model : candidates) {
            if (isInCooldown(model)) {
                cooling.add(model);
            } else {
                healthy.add(model);
            }
        }
        cooling.sort(Comparator.comparingLong(m -> cooldownUntilMs.getOrDefault(m, 0L)));
        List<String> ordered = new ArrayList<>(healthy.size() + cooling.size());
        ordered.addAll(healthy);
        ordered.addAll(cooling);
        return ordered;
    }
}
