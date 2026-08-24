package com.path.wallet.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.github.f4b6a3.uuid.UuidCreator;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Transaction {

    @Id
    @Column(name = "transaction_id", nullable = false, updatable = false)
    private UUID transactionId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "asset_id", nullable = false)
    @JsonIgnore
    private Asset asset;

    @Column(nullable = false, precision = 18, scale = 6)
    private BigDecimal quantity;

    @Column(name = "buy_price_per_unit", nullable = false, precision = 18, scale = 4)
    private BigDecimal buyPricePerUnit;

    @Column(name = "total_cost", precision = 18, scale = 4, insertable = false, updatable = false)
    private BigDecimal totalCost;

    @Column(name = "purchase_date", nullable = false)
    @Builder.Default
    private Instant purchaseDate = Instant.now();

    @Column(columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.transactionId == null) {
            this.transactionId = UuidCreator.getTimeOrderedEpoch();
        }
    }
}
