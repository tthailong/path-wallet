package com.path.wallet.controller;

import com.path.wallet.dto.TransactionRequest;
import com.path.wallet.entity.Transaction;
import com.path.wallet.service.TransactionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/wallet")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;

    @GetMapping("/assets/{assetId}/transactions")
    public ResponseEntity<List<Transaction>> getTransactions(@PathVariable UUID assetId, Principal principal) {
        return ResponseEntity.ok(transactionService.getTransactions(assetId, principal.getName()));
    }

    @PostMapping("/assets/{assetId}/transactions")
    public ResponseEntity<Transaction> createTransaction(
            @PathVariable UUID assetId,
            @Valid @RequestBody TransactionRequest request,
            Principal principal) {
        Transaction tx = transactionService.createTransaction(assetId, request, principal.getName());
        return new ResponseEntity<>(tx, HttpStatus.CREATED);
    }

    @DeleteMapping("/transactions/{transactionId}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable UUID transactionId, Principal principal) {
        transactionService.deleteTransaction(transactionId, principal.getName());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/transactions/{transactionId}")
    public ResponseEntity<Transaction> updateTransaction(
            @PathVariable UUID transactionId,
            @Valid @RequestBody TransactionRequest request,
            Principal principal) {
        Transaction tx = transactionService.updateTransaction(transactionId, request, principal.getName());
        return ResponseEntity.ok(tx);
    }
}
