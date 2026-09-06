package com.path.gateway.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/system")
public class SystemWarmupController {

    private final WebClient webClient = WebClient.builder().build();

    @Value("${AUTH_SERVICE_URL:http://localhost:8081}")
    private String authServiceUrl;

    @Value("${WALLET_SERVICE_URL:http://localhost:8083}")
    private String walletServiceUrl;

    @Value("${SCRAPER_SERVICE_URL:http://localhost:8000}")
    private String scraperServiceUrl;

    @GetMapping("/warmup")
    public Mono<ResponseEntity<Map<String, String>>> warmupAllServices() {
        List<String> targetUrls = List.of(
            authServiceUrl + "/actuator/health",
            walletServiceUrl + "/actuator/health",
            scraperServiceUrl + "/actuator/health"
        );

        // Asynchronously fire-and-forget HTTP hits to each downstream service
        // to spin up any cold-started Render containers in parallel.
        for (String url : targetUrls) {
            webClient.get()
                .uri(url)
                .retrieve()
                .toBodilessEntity()
                .timeout(Duration.ofSeconds(60))
                .subscribe(
                    res -> {},
                    err -> {} // Ignore timeouts/errors as the sole purpose is triggering cold-start HTTP traffic
                );
        }

        // Immediately respond to frontend without blocking the UI
        return Mono.just(ResponseEntity.ok(Map.of("status", "Warming up all downstream services")));
    }
}
