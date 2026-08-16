package com.path.wallet.controller;

import com.path.wallet.dto.ValuationResponse;
import com.path.wallet.service.ValuationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/wallet")
@RequiredArgsConstructor
public class ValuationController {

    private final ValuationService valuationService;

    @GetMapping("/valuation")
    public ResponseEntity<List<ValuationResponse>> getGlobalValuation(Principal principal) {
        return ResponseEntity.ok(valuationService.getGlobalValuation(principal.getName()));
    }

    @GetMapping("/blocks/{blockId}/valuation")
    public ResponseEntity<ValuationResponse> getBlockValuation(
            @PathVariable UUID blockId,
            Principal principal) {
        return ResponseEntity.ok(valuationService.getBlockValuation(blockId, principal.getName()));
    }
}
