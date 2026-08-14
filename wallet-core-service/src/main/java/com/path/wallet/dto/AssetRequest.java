package com.path.wallet.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import java.math.BigDecimal;

@Data
public class AssetRequest {

    @NotBlank(message = "Asset name is required")
    private String assetName;

    @NotBlank(message = "Asset category is required")
    private String assetCategory; // 'GOLD', 'FOREX', 'CASH', 'CRYPTO'

    private BigDecimal latestScrapedPrice;
}
