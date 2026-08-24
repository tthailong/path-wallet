package com.path.wallet.service;

import com.path.wallet.dto.BlockRequest;
import com.path.wallet.entity.Asset;
import com.path.wallet.entity.DashboardBlock;
import com.path.wallet.entity.User;
import com.path.wallet.repository.AssetRepository;
import com.path.wallet.repository.DashboardBlockRepository;
import com.path.wallet.repository.PriceHistoryRepository;
import com.path.wallet.repository.TransactionRepository;
import com.path.wallet.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class BlockService {

    private final DashboardBlockRepository blockRepository;
    private final UserRepository userRepository;
    private final AssetRepository assetRepository;
    private final TransactionRepository transactionRepository;
    private final PriceHistoryRepository priceHistoryRepository;

    @Transactional(readOnly = true)
    public List<DashboardBlock> getBlocks(String email) {
        return blockRepository.findByUserEmail(email);
    }

    @Transactional
    public DashboardBlock createBlock(BlockRequest request, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found with email: " + email));

        DashboardBlock block = DashboardBlock.builder()
                .user(user)
                .title(request.getTitle())
                .currency(request.getCurrency())
                .scrapeTargetUrl(request.getScrapeTargetUrl())
                .customSelector(request.getCustomSelector())
                .gridX(request.getGridX() != null ? request.getGridX() : 0)
                .gridY(request.getGridY() != null ? request.getGridY() : 0)
                .gridW(request.getGridW() != null ? request.getGridW() : 2)
                .gridH(request.getGridH() != null ? request.getGridH() : 2)
                .build();

        return blockRepository.save(block);
    }

    @Transactional
    public DashboardBlock updateBlock(UUID blockId, BlockRequest request, String email) {
        DashboardBlock block = blockRepository.findById(blockId)
                .orElseThrow(() -> new IllegalArgumentException("Block not found with ID: " + blockId));

        if (!block.getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to block");
        }

        block.setTitle(request.getTitle());
        block.setCurrency(request.getCurrency());
        block.setScrapeTargetUrl(request.getScrapeTargetUrl());
        block.setCustomSelector(request.getCustomSelector());
        
        if (request.getGridX() != null) block.setGridX(request.getGridX());
        if (request.getGridY() != null) block.setGridY(request.getGridY());
        if (request.getGridW() != null) block.setGridW(request.getGridW());
        if (request.getGridH() != null) block.setGridH(request.getGridH());

        return blockRepository.save(block);
    }

    @Transactional
    public void deleteBlock(UUID blockId, String email) {
        DashboardBlock block = blockRepository.findById(blockId)
                .orElseThrow(() -> new IllegalArgumentException("Block not found with ID: " + blockId));

        if (!block.getUser().getEmail().equals(email)) {
            throw new SecurityException("Unauthorized access to block");
        }

        // Find linked assets and clean up their histories / transactions
        List<Asset> assets = assetRepository.findByBlock(block);
        for (Asset asset : assets) {
            transactionRepository.deleteAll(transactionRepository.findByAsset(asset));
            priceHistoryRepository.deleteAll(priceHistoryRepository.findByAssetOrderByRecordedAtAsc(asset));
            assetRepository.delete(asset);
        }

        blockRepository.delete(block);
    }
}
