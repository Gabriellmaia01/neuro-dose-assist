package com.neurodose.ai;

import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisResponse;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Cache LRU limitado em memória (máx. 256 entradas, TTL 15 min) para respostas de análise clínica.
 * Evita consumo duplicado da cota gratuita e entrega resposta instantânea (< 20ms) em consultas repetidas.
 */
@Component
public class AiResponseCache {

    private static final int MAX_ENTRIES = 256;
    private static final long TTL_MS = 15 * 60_000L;

    private record CacheEntry(AiDosageAnalysisResponse response, long expiresAtMs) {}

    private final Map<String, CacheEntry> store;
    private final Clock clock;
    private final long ttlMs;

    public AiResponseCache() {
        this(Clock.systemUTC(), TTL_MS);
    }

    AiResponseCache(Clock clock, long ttlMs) {
        this.clock = clock;
        this.ttlMs = ttlMs;
        this.store = Collections.synchronizedMap(new LinkedHashMap<>(64, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, CacheEntry> eldest) {
                return size() > MAX_ENTRIES;
            }
        });
    }

    public Optional<AiDosageAnalysisResponse> get(String key) {
        CacheEntry entry = store.get(key);
        if (entry == null) {
            return Optional.empty();
        }
        if (clock.millis() > entry.expiresAtMs()) {
            store.remove(key);
            return Optional.empty();
        }
        return Optional.of(entry.response());
    }

    public void put(String key, AiDosageAnalysisResponse response) {
        store.put(key, new CacheEntry(response, clock.millis() + ttlMs));
    }

    public void clear() {
        store.clear();
    }
}
