package com.path.wallet.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class BlockRequest {

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Currency is required")
    private String currency; // 'VND', 'USD', 'EUR', 'GOLD_TAEL'

    private String scrapeTargetUrl;
    private String customSelector;
    private Integer gridX;
    private Integer gridY;
    private Integer gridW;
    private Integer gridH;
}
