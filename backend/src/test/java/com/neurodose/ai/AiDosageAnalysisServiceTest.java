package com.neurodose.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisRequest;
import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisResponse;
import com.neurodose.ai.AiDosageDtos.DeterministicSummaryPayload;
import com.neurodose.ai.AiDosageDtos.SubjectiveStatePayload;
import com.neurodose.dose.DoseRecordRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class AiDosageAnalysisServiceTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final ClinicalInputSanitizer sanitizer = new ClinicalInputSanitizer();
    private final DoseRecordRepository doseRepo = Mockito.mock(DoseRecordRepository.class);
    private final LongitudinalContextAggregator aggregator = new LongitudinalContextAggregator(doseRepo, sanitizer);
    private final NeuroPsychRulesEngine rulesEngine = new NeuroPsychRulesEngine();
    private final ClinicalOutputValidator validator = new ClinicalOutputValidator();

    private AiDosageAnalysisService createService(AiProperties props, RestClient restClient) {
        return new AiDosageAnalysisService(
                props,
                restClient,
                objectMapper,
                sanitizer,
                aggregator,
                rulesEngine,
                new ModelHealthTracker(Clock.systemUTC(), 90_000L),
                new AiResponseCache(Clock.systemUTC(), 900_000L),
                validator
        );
    }

    private AiDosageAnalysisRequest sampleRequest(boolean forceRefresh) {
        return new AiDosageAnalysisRequest(
                null,
                null,
                34,
                "Feminino",
                "Transtorno Depressivo Maior",
                "Sertralina",
                "Cloridrato de sertralina",
                "ISRS",
                "50",
                "mg",
                25.0,
                200.0,
                "08:00",
                "Manutenção",
                List.of("Sertralina"),
                "Nenhuma",
                new SubjectiveStatePayload(4, 7, 7, "Leve náusea", 2, 1, 3),
                new DeterministicSummaryPayload(82, "Manter esquema atual", List.of("[Baixo] Faixa terapêutica: Dentro do esperado")),
                List.of(),
                forceRefresh
        );
    }

    @Test
    void shouldReturn503WhenAiIsDisabled() {
        AiProperties props = new AiProperties(false, "https://openrouter.ai/api/v1", "sk-test", "nvidia/nemotron-3.5-lightning:free", "", 10000, 1200, "", "");
        AiDosageAnalysisService service = createService(props, RestClient.builder().build());

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.analyze(sampleRequest(false)));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, ex.getStatusCode());
    }

    @Test
    void shouldParseV2JsonCacheSecondCallAndBypassCacheOnForceRefresh() {
        AiProperties props = new AiProperties(true, "https://openrouter.ai/api/v1", "sk-test", "nvidia/nemotron-3.5-lightning:free", "", 10000, 1200, "https://neurodose.app", "NeuroDose");
        RestClient.Builder builder = RestClient.builder().baseUrl(props.resolvedBaseUrl());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiDosageAnalysisService service = createService(props, builder.build());

        String providerJson = """
                {
                  "model": "nvidia/nemotron-3.5-lightning:free",
                  "choices": [
                    {
                      "message": {
                        "content": "```json\\n{\\"triageLevel\\":\\"rotina\\",\\"summary\\":\\"Dose de 50 mg de sertralina na faixa habitual.\\",\\"pharmacologicalRationale\\":\\"ISRS seletivo com boa tolerabilidade matinal.\\",\\"longitudinalTrend\\":\\"\\",\\"clinicalHighlights\\":[\\"Boa tolerabilidade\\",\\"Náusea leve esperada\\"],\\"monitoringSuggestions\\":[\\"Acompanhar sono\\"],\\"questionsForConsultation\\":[\\"Houve impacto no apetite ou sono?\\"]}\\n```"
                      }
                    }
                  ]
                }
                """;

        // 1ª chamada -> vai ao provedor
        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer sk-test"))
                .andRespond(withSuccess(providerJson, MediaType.APPLICATION_JSON));
        // 3ª chamada (forceRefresh=true) -> ignora cache e chama provedor novamente
        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andRespond(withSuccess(providerJson, MediaType.APPLICATION_JSON));

        AiDosageAnalysisResponse first = service.analyze("ws-1", sampleRequest(false));
        AiDosageAnalysisResponse secondCached = service.analyze("ws-1", sampleRequest(false));
        AiDosageAnalysisResponse thirdRefreshed = service.analyze("ws-1", sampleRequest(true));

        server.verify();
        assertFalse(first.cached());
        assertTrue(secondCached.cached());
        assertFalse(thirdRefreshed.cached());
        assertEquals("rotina", first.triageLevel());
        assertEquals(1, first.questionsForConsultation().size());
        assertFalse(first.evidenceBasis().isEmpty());
    }

    @Test
    void shouldFallbackAndActivateCircuitBreakerWhenPrimaryModelHits429() {
        AiProperties props = new AiProperties(
                true,
                "https://openrouter.ai/api/v1",
                "sk-test",
                "model-primary:free",
                "model-fallback:free",
                10000,
                1200,
                "",
                ""
        );
        RestClient.Builder builder = RestClient.builder().baseUrl(props.resolvedBaseUrl());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiDosageAnalysisService service = createService(props, builder.build());

        String fallbackJson = """
                {
                  "model": "model-fallback:free",
                  "choices": [
                    {
                      "message": {
                        "content": "{\\"triageLevel\\":\\"rotina\\",\\"summary\\":\\"Parecer gerado pelo fallback saudável.\\",\\"clinicalHighlights\\":[\\"Faixa adequada\\"],\\"monitoringSuggestions\\":[\\"Acompanhar tolerabilidade\\"]}"
                      }
                    }
                  ]
                }
                """;

        // 1ª chamada: primary retorna 429 (entra em cooldown) -> fallback responde 200
        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andExpect(jsonPath("$.model").value("model-primary:free"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));
        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andExpect(jsonPath("$.model").value("model-fallback:free"))
                .andRespond(withSuccess(fallbackJson, MediaType.APPLICATION_JSON));

        // 2ª chamada (forceRefresh=true): circuit breaker pula primary e vai DIRETO para fallback!
        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andExpect(jsonPath("$.model").value("model-fallback:free"))
                .andRespond(withSuccess(fallbackJson, MediaType.APPLICATION_JSON));

        AiDosageAnalysisResponse first = service.analyze("ws-1", sampleRequest(false));
        AiDosageAnalysisResponse second = service.analyze("ws-1", sampleRequest(true));

        server.verify();
        assertEquals("model-fallback:free", first.model());
        assertEquals("model-fallback:free", second.model());
    }

    @Test
    void shouldMapProvider404WithActionableMessage() {
        AiProperties props = new AiProperties(true, "https://openrouter.ai/api/v1", "sk-test", "modelo-inexistente:free", "", 10000, 1200, "", "");
        RestClient.Builder builder = RestClient.builder().baseUrl(props.resolvedBaseUrl());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiDosageAnalysisService service = createService(props, builder.build());

        server.expect(requestTo("https://openrouter.ai/api/v1/chat/completions"))
                .andRespond(withStatus(HttpStatus.NOT_FOUND)
                        .body("{\"error\":{\"message\":\"No endpoints found\"}}")
                        .contentType(MediaType.APPLICATION_JSON));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.analyze(sampleRequest(false)));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatusCode());
        assertNotNull(ex.getReason());
        assertTrue(ex.getReason().contains("política de privacidade"));
    }

    @Test
    void shouldReturn502WhenModelReturnsInvalidJson() {
        AiProperties props = new AiProperties(true, "https://api.openai.com/v1", "sk-test", "gpt-4o-mini", "", 10000, 1200, "", "");
        RestClient.Builder builder = RestClient.builder().baseUrl(props.resolvedBaseUrl());
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AiDosageAnalysisService service = createService(props, builder.build());

        String invalidContent = """
                {
                  "model": "gpt-4o-mini",
                  "choices": [{"message": {"content": "Texto livre sem JSON"}}]
                }
                """;

        server.expect(requestTo("https://api.openai.com/v1/chat/completions"))
                .andRespond(withSuccess(invalidContent, MediaType.APPLICATION_JSON));

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> service.analyze(sampleRequest(false)));
        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatusCode());
    }
}
