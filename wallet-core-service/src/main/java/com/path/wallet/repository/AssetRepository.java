package com.path.wallet.repository;

import com.path.wallet.entity.Asset;
import com.path.wallet.entity.DashboardBlock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AssetRepository extends JpaRepository<Asset, UUID> {
    List<Asset> findByBlock(DashboardBlock block);
    List<Asset> findByBlockBlockId(UUID blockId);
}
