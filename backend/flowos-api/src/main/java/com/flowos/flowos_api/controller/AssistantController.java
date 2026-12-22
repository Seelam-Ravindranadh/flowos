package com.flowos.flowos_api.controller;

import com.flowos.flowos_api.service.AssistantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/assistant")
@RequiredArgsConstructor
@Tag(name = "Flow AI CFO Copilot APIs")
public class AssistantController {

    private final AssistantService assistantService;

    @PostMapping("/chat")
    @Operation(summary = "Ask Flow AI Copilot with live tenant PostgreSQL ledger context")
    public Map<String, Object> chat(@RequestBody Map<String, Object> payload) {
        Long companyId = payload.get("companyId") != null
                ? Long.valueOf(payload.get("companyId").toString())
                : 1L;
        String message = payload.getOrDefault("message", "Summarize my cash position").toString();
        return assistantService.askCopilot(companyId, message);
    }
}