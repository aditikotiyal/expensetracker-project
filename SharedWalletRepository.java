package com.example.expensetracker.repository;

import com.example.expensetracker.model.SharedWallet;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SharedWalletRepository extends JpaRepository<SharedWallet, Long> {
    List<SharedWallet> findByOwnerUsername(String ownerUsername);
    List<SharedWallet> findByMembersCsvContaining(String username);
}
