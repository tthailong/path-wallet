package com.path.wallet.repository;

import com.path.wallet.entity.DashboardBlock;
import com.path.wallet.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface DashboardBlockRepository extends JpaRepository<DashboardBlock, UUID> {
    List<DashboardBlock> findByUser(User user);
    List<DashboardBlock> findByUserEmail(String email);
}
