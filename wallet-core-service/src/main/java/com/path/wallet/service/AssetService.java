package com.path.wallet.service;

import com.path.wallet.dto.AssetRequest;
import com.path.wallet.entity.Asset;
import com.path.wallet.entity.DashboardBlock;
import com.path.wallet.entity.PriceHistory;
import com.path.wallet.repository.AssetRepository;
import com.path.wallet.repository.DashboardBlockRepository;
import com.path.wallet.repository.PriceHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AssetService {

    private final AssetRepository assetRepository;
    private final DashboardBlockRepository blockRepository;
    private final PriceHistoryRepository priceHistoryRepository;

    @Transactional(readOnly = true)
    public List<Asset> getAssetsInBlock(UUID blockId, String email) {
        DashboardBlock block = blockRepository.findById(blockId)
                .orElseThrow(() -> new IllegalArgumentException("Block not found with ID: " + blockId));

        if (!block.getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to block assets");
        }

        return assetRepository.findByBlockBlockId(blockId);
    }

    @Transactional
    public Asset createAsset(UUID blockId, AssetRequest request, String email) {
        DashboardBlock block = blockRepository.findById(blockId)
                .orElseThrow(() -> new IllegalArgumentException("Block not found with ID: " + blockId));

        if (!block.getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to block");
        }

        Asset asset = Asset.builder()
                .block(block)
                .assetName(request.getAssetName())
                .assetCategory(request.getAssetCategory())
                .latestScrapedPrice(request.getLatestScrapedPrice() != null ? request.getLatestScrapedPrice() : BigDecimal.ZERO)
                .build();

        Asset savedAsset = assetRepository.save(asset);

        // Save initial price history if price is set
        if (savedAsset.getLatestScrapedPrice().compareTo(BigDecimal.ZERO) > 0) {
            PriceHistory history = PriceHistory.builder()
                    .asset(savedAsset)
                    .price(savedAsset.getLatestScrapedPrice())
                    .build();
            priceHistoryRepository.save(history);
        }

        return savedAsset;
    }

    @Transactional
    public Asset updateAsset(UUID assetId, AssetRequest request, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset");
        }

        asset.setAssetName(request.getAssetName());
        asset.setAssetCategory(request.getAssetCategory());

        if (request.getLatestScrapedPrice() != null) {
            BigDecimal oldPrice = asset.getLatestScrapedPrice();
            asset.setLatestScrapedPrice(request.getLatestScrapedPrice());
            
            // Only add history if price changed
            if (oldPrice.compareTo(request.getLatestScrapedPrice()) != 0) {
                PriceHistory history = PriceHistory.builder()
                        .asset(asset)
                        .price(request.getLatestScrapedPrice())
                        .build();
                priceHistoryRepository.save(history);
            }
        }

        return assetRepository.save(asset);
    }

    @Transactional
    public void deleteAsset(UUID assetId, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset");
        }

        assetRepository.delete(asset);
    }

    @Transactional
    public void logPrice(UUID assetId, BigDecimal price, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset");
        }

        asset.setLatestScrapedPrice(price);
        assetRepository.save(asset);

        PriceHistory history = PriceHistory.builder()
                .asset(asset)
                .price(price)
                .build();
        priceHistoryRepository.save(history);
    }

    @Transactional(readOnly = true)
    public List<PriceHistory> getPriceHistory(UUID assetId, String email) {
        Asset asset = assetRepository.findById(assetId)
                .orElseThrow(() -> new IllegalArgumentException("Asset not found with ID: " + assetId));

        if (!asset.getBlock().getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to asset history");
        }

        return priceHistoryRepository.findByAssetAssetIdOrderByRecordedAtAsc(assetId);
    }
}
