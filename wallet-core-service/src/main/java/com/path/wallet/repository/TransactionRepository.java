package com.path.wallet.repository;

import com.path.wallet.entity.Asset;
import com.path.wallet.entity.Transaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, UUID> {
    List<Transaction> findByAsset(Asset asset);
    List<Transaction> findByAssetAssetId(UUID assetId);
}
