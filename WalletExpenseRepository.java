package com.example.expensetracker.repository;

import com.example.expensetracker.model.WalletExpense;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WalletExpenseRepository extends JpaRepository<WalletExpense, Long> {
    List<WalletExpense> findByWalletId(Long walletId);
}
