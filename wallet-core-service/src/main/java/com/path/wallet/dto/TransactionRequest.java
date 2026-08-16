package com.path.wallet.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;
import java.math.BigDecimal;
import java.time.Instant;

@Data
public class TransactionRequest {

    @NotNull(message = "Quantity is required")
    private BigDecimal quantity;

    @NotNull(message = "Buy price per unit is required")
    private BigDecimal buyPricePerUnit;

    private Instant purchaseDate;
    private String notes;
}
