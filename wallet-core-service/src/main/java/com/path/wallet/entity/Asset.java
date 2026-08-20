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
@Table(name = "assets")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Asset {

    @Id
    @Column(name = "asset_id", nullable = false, updatable = false)
    private UUID assetId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "block_id", nullable = false)
    @JsonIgnore
    private DashboardBlock block;

    @Column(name = "asset_name", nullable = false, length = 100)
    private String assetName;

    @Column(name = "asset_category", nullable = false, length = 50)
    private String assetCategory; // 'GOLD', 'FOREX', 'CASH', 'CRYPTO'

    @Column(name = "latest_scraped_price", precision = 18, scale = 4)
    @Builder.Default
    private BigDecimal latestScrapedPrice = BigDecimal.ZERO;

    @Column(name = "last_scraped_at")
    private Instant lastScrapedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @OneToMany(mappedBy = "asset", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @Builder.Default
    private java.util.List<Transaction> transactions = new java.util.ArrayList<>();

    @PrePersist
    protected void onCreate() {
        if (this.assetId == null) {
            this.assetId = UuidCreator.getTimeOrderedEpoch();
        }
    }
}
