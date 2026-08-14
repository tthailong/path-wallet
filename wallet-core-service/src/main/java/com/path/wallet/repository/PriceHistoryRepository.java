package com.path.wallet.repository;

import com.path.wallet.entity.Asset;
import com.path.wallet.entity.PriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PriceHistoryRepository extends JpaRepository<PriceHistory, UUID> {
    List<PriceHistory> findByAssetOrderByRecordedAtAsc(Asset asset);
    List<PriceHistory> findByAssetAssetIdOrderByRecordedAtAsc(UUID assetId);
}
