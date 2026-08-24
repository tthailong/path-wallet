package com.path.wallet.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.github.f4b6a3.uuid.UuidCreator;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "dashboard_blocks")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DashboardBlock {

    @Id
    @Column(name = "block_id", nullable = false, updatable = false)
    private UUID blockId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnore
    private User user;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(nullable = false, length = 10)
    private String currency; // 'VND', 'USD', 'EUR', 'GOLD_TAEL'

    @Column(name = "scrape_target_url", columnDefinition = "TEXT")
    private String scrapeTargetUrl;

    @Column(name = "custom_selector", length = 255)
    private String customSelector;

    @Column(name = "grid_x", nullable = false)
    @Builder.Default
    private Integer gridX = 0;

    @Column(name = "grid_y", nullable = false)
    @Builder.Default
    private Integer gridY = 0;

    @Column(name = "grid_w", nullable = false)
    @Builder.Default
    private Integer gridW = 2;

    @Column(name = "grid_h", nullable = false)
    @Builder.Default
    private Integer gridH = 2;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        if (this.blockId == null) {
            this.blockId = UuidCreator.getTimeOrderedEpoch();
        }
    }
}
