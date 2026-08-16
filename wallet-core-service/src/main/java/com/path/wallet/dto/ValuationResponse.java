package com.path.wallet.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ValuationResponse {
    private BigDecimal totalCost;
    private BigDecimal currentValue;
    private BigDecimal absoluteProfitLoss;
    private BigDecimal roiPercentage;
    private String currency;
}
