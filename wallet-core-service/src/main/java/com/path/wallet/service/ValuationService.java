package com.path.wallet.service;

import com.path.wallet.dto.ValuationResponse;
import com.path.wallet.entity.Asset;
import com.path.wallet.entity.DashboardBlock;
import com.path.wallet.entity.Transaction;
import com.path.wallet.repository.AssetRepository;
import com.path.wallet.repository.DashboardBlockRepository;
import com.path.wallet.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ValuationService {

    private final DashboardBlockRepository blockRepository;
    private final AssetRepository assetRepository;
    private final TransactionRepository transactionRepository;

    @Transactional(readOnly = true)
    public ValuationResponse getBlockValuation(UUID blockId, String email) {
        DashboardBlock block = blockRepository.findById(blockId)
                .orElseThrow(() -> new IllegalArgumentException("Block not found with ID: " + blockId));

        if (!block.getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to block valuation");
        }

        List<Asset> assets = assetRepository.findByBlockBlockId(blockId);
        return computeValuationForAssets(assets, block.getCurrency());
    }

    @Transactional(readOnly = true)
    public List<ValuationResponse> getGlobalValuation(String email) {
        List<DashboardBlock> blocks = blockRepository.findByUserEmail(email);
        
        // Group blocks by currency
        Map<String, List<DashboardBlock>> blocksByCurrency = blocks.stream()
                .collect(Collectors.groupingBy(DashboardBlock::getCurrency));

        List<ValuationResponse> globalValuations = new ArrayList<>();

        for (Map.Entry<String, List<DashboardBlock>> entry : blocksByCurrency.entrySet()) {
            String currency = entry.getKey();
            List<DashboardBlock> currencyBlocks = entry.getValue();
            
            // Gather all assets for these blocks
            List<Asset> currencyAssets = currencyBlocks.stream()
                    .flatMap(b -> assetRepository.findByBlockBlockId(b.getBlockId()).stream())
                    .collect(Collectors.toList());

            globalValuations.add(computeValuationForAssets(currencyAssets, currency));
        }

        return globalValuations;
    }

    private ValuationResponse computeValuationForAssets(List<Asset> assets, String currency) {
        BigDecimal totalCost = BigDecimal.ZERO;
        BigDecimal currentValue = BigDecimal.ZERO;

        for (Asset asset : assets) {
            List<Transaction> transactions = transactionRepository.findByAssetAssetId(asset.getAssetId());
            
            BigDecimal assetTotalQty = BigDecimal.ZERO;
            BigDecimal assetTotalCost = BigDecimal.ZERO;

            for (Transaction tx : transactions) {
                assetTotalQty = assetTotalQty.add(tx.getQuantity());
                // Handle total cost from database generated column (or fallback recalculation)
                BigDecimal txCost = tx.getTotalCost();
                if (txCost == null) {
                    txCost = tx.getQuantity().multiply(tx.getBuyPricePerUnit());
                }
                assetTotalCost = assetTotalCost.add(txCost);
            }

            BigDecimal unitPrice = asset.getLatestScrapedPrice() != null ? asset.getLatestScrapedPrice() : BigDecimal.ONE;
            BigDecimal assetCurrentVal = assetTotalQty.multiply(unitPrice);

            totalCost = totalCost.add(assetTotalCost);
            currentValue = currentValue.add(assetCurrentVal);
        }

        BigDecimal absoluteProfitLoss = currentValue.subtract(totalCost);
        BigDecimal roiPercentage = BigDecimal.ZERO;

        if (totalCost.compareTo(BigDecimal.ZERO) > 0) {
            roiPercentage = absoluteProfitLoss
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalCost, 4, RoundingMode.HALF_UP);
        }

        return ValuationResponse.builder()
                .totalCost(totalCost.setScale(4, RoundingMode.HALF_UP))
                .currentValue(currentValue.setScale(4, RoundingMode.HALF_UP))
                .absoluteProfitLoss(absoluteProfitLoss.setScale(4, RoundingMode.HALF_UP))
                .roiPercentage(roiPercentage.setScale(2, RoundingMode.HALF_UP))
                .currency(currency)
                .build();
    }
}
