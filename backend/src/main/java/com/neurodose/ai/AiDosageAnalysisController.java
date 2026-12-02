package com.neurodose.ai;

import com.neurodose.activity.ActivityLogService;
import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisRequest;
import com.neurodose.ai.AiDosageDtos.AiDosageAnalysisResponse;
import com.neurodose.security.AuthenticatedUser;
import com.neurodose.security.TenantAccessGuard;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/workspaces/{workspaceId}/ai")
public class AiDosageAnalysisController {

    private final AiDosageAnalysisService aiService;
    private final TenantAccessGuard guard;
    private final ActivityLogService activityLogService;

    public AiDosageAnalysisController(
            AiDosageAnalysisService aiService,
            TenantAccessGuard guard,
            ActivityLogService activityLogService
    ) {
        this.aiService = aiService;
        this.guard = guard;
        this.activityLogService = activityLogService;
    }

    @PostMapping("/dosage-analysis")
    public AiDosageAnalysisResponse analyzeDosage(
            @PathVariable String workspaceId,
            @Valid @RequestBody AiDosageAnalysisRequest request
    ) {
        AuthenticatedUser actor = guard.requireWorkspaceAccess(workspaceId);
        AiDosageAnalysisResponse response = aiService.analyze(workspaceId, request);

        activityLogService.record(
                workspaceId,
                actor.uid(),
                "create",
                "ai_dosage_analysis",
                workspaceId,
                request.medicationName().trim() + " " + request.doseAmount().trim(),
                actor.name(),
                actor.email(),
                Map.of(
                        "model", response.model(),
                        "triageLevel", response.triageLevel(),
                        "cached", response.cached(),
                        "latencyMs", response.latencyMs()
                )
        );

        return response;
    }
}
