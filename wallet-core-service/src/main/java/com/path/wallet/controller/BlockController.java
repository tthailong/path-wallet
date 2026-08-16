package com.path.wallet.controller;

import com.path.wallet.dto.BlockRequest;
import com.path.wallet.entity.DashboardBlock;
import com.path.wallet.service.BlockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/wallet/blocks")
@RequiredArgsConstructor
public class BlockController {

    private final BlockService blockService;

    @GetMapping
    public ResponseEntity<List<DashboardBlock>> getBlocks(Principal principal) {
        return ResponseEntity.ok(blockService.getBlocks(principal.getName()));
    }

    @PostMapping
    public ResponseEntity<DashboardBlock> createBlock(@Valid @RequestBody BlockRequest request, Principal principal) {
        DashboardBlock block = blockService.createBlock(request, principal.getName());
        return new ResponseEntity<>(block, HttpStatus.CREATED);
    }

    @PutMapping("/{blockId}")
    public ResponseEntity<DashboardBlock> updateBlock(
            @PathVariable UUID blockId,
            @Valid @RequestBody BlockRequest request,
            Principal principal) {
        return ResponseEntity.ok(blockService.updateBlock(blockId, request, principal.getName()));
    }

    @DeleteMapping("/{blockId}")
    public ResponseEntity<Void> deleteBlock(@PathVariable UUID blockId, Principal principal) {
        blockService.deleteBlock(blockId, principal.getName());
        return ResponseEntity.noContent().build();
    }
}
