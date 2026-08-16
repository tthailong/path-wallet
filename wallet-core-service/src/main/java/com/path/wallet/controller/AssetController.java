package com.path.wallet.controller;

import com.path.wallet.dto.AssetRequest;
import com.path.wallet.entity.Asset;
import com.path.wallet.entity.PriceHistory;
import com.path.wallet.service.AssetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/wallet")
@RequiredArgsConstructor
public class AssetController {

    private final AssetService assetService;

    @GetMapping("/blocks/{blockId}/assets")
    public ResponseEntity<List<Asset>> getAssets(@PathVariable UUID blockId, Principal principal) {
        return ResponseEntity.ok(assetService.getAssetsInBlock(blockId, principal.getName()));
    }

    @PostMapping("/blocks/{blockId}/assets")
    public ResponseEntity<Asset> createAsset(
            @PathVariable UUID blockId,
            @Valid @RequestBody AssetRequest request,
            Principal principal) {
        Asset asset = assetService.createAsset(blockId, request, principal.getName());
        return new ResponseEntity<>(asset, HttpStatus.CREATED);
    }

    @PutMapping("/assets/{assetId}")
    public ResponseEntity<Asset> updateAsset(
            @PathVariable UUID assetId,
            @Valid @RequestBody AssetRequest request,
            Principal principal) {
        return ResponseEntity.ok(assetService.updateAsset(assetId, request, principal.getName()));
    }

    @DeleteMapping("/assets/{assetId}")
    public ResponseEntity<Void> deleteAsset(@PathVariable UUID assetId, Principal principal) {
        assetService.deleteAsset(assetId, principal.getName());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/assets/{assetId}/prices")
    public ResponseEntity<Void> logPrice(
            @PathVariable UUID assetId,
            @RequestParam BigDecimal price,
            Principal principal) {
        assetService.logPrice(assetId, price, principal.getName());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/assets/{assetId}/sparkline")
    public ResponseEntity<List<PriceHistory>> getSparkline(@PathVariable UUID assetId, Principal principal) {
        return ResponseEntity.ok(assetService.getPriceHistory(assetId, principal.getName()));
    }
}
