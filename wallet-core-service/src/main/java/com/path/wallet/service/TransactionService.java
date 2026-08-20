package com.path.wallet.service;

import com.path.wallet.dto.TransactionRequest;
import com.path.wallet.entity.Asset;
import com.path.wallet.entity.Transaction;
import com.path.wallet.repository.AssetRepository;
import com.path.wallet.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AssetRepository assetRepository;

    @Transactional(readOnly = true)
    public List<Transaction> getTransactions(UUID assetId, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset transactions");
        }

        return transactionRepository.findByAssetAssetId(assetId);
    }

    @Transactional
    public Transaction createTransaction(UUID assetId, TransactionRequest request, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset");
        }

        Transaction transaction = Transaction.builder()
                .asset(asset)
                .quantity(request.getQuantity())
                .buyPricePerUnit(request.getBuyPricePerUnit())
                .purchaseDate(request.getPurchaseDate() != null ? request.getPurchaseDate() : Instant.now())
                .notes(request.getNotes())
                .build();

        return transactionRepository.save(transaction);
    }

    @Transactional
    public void deleteTransaction(UUID transactionId, String email) {
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found with ID: " + transactionId));

        Asset asset = transaction.getAsset();
        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to transaction");
        }

        if (asset.getTransactions() != null) {
            asset.getTransactions().removeIf(t -> t.getTransactionId().equals(transactionId));
        }

        transactionRepository.delete(transaction);
    }

    @Transactional
    public Transaction updateTransaction(UUID transactionId, TransactionRequest request, String email) {
        Transaction transaction = transactionRepository.findById(transactionId)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found with ID: " + transactionId));

        if (!transaction.getAsset().getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to transaction");
        }

        transaction.setQuantity(request.getQuantity());
        transaction.setBuyPricePerUnit(request.getBuyPricePerUnit());
        if (request.getPurchaseDate() != null) {
            transaction.setPurchaseDate(request.getPurchaseDate());
        }
        transaction.setNotes(request.getNotes());

        return transactionRepository.save(transaction);
    }
}
