package com.example.expensetracker.controller;

import com.example.expensetracker.dto.CreateWalletRequest;
import com.example.expensetracker.dto.WalletExpenseRequest;
import com.example.expensetracker.model.SharedWallet;
import com.example.expensetracker.model.WalletExpense;
import com.example.expensetracker.repository.SharedWalletRepository;
import com.example.expensetracker.repository.WalletExpenseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/wallets")
@CrossOrigin(origins = "*")
public class SharedWalletController {

    @Autowired
    private SharedWalletRepository sharedWalletRepository;

    @Autowired
    private WalletExpenseRepository walletExpenseRepository;

    @PostMapping
    public ResponseEntity<?> createWallet(@RequestBody CreateWalletRequest request) {
        SharedWallet wallet = new SharedWallet();
        wallet.setName(request.getName());
        wallet.setOwnerUsername(request.getOwnerUsername());
        wallet.setMembersCsv(request.getMembersCsv() == null ? "" : request.getMembersCsv());
        return ResponseEntity.ok(sharedWalletRepository.save(wallet));
    }

    @GetMapping("/{username}")
    public List<SharedWallet> getUserWallets(@PathVariable String username) {
        List<SharedWallet> owned = sharedWalletRepository.findByOwnerUsername(username);
        List<SharedWallet> shared = sharedWalletRepository.findByMembersCsvContaining(username);
        Map<Long, SharedWallet> unique = new LinkedHashMap<>();
        for (SharedWallet wallet : owned) unique.put(wallet.getId(), wallet);
        for (SharedWallet wallet : shared) unique.put(wallet.getId(), wallet);
        return new ArrayList<>(unique.values());
    }

    @PostMapping("/{walletId}/expenses")
    public ResponseEntity<?> addWalletExpense(@PathVariable Long walletId, @RequestBody WalletExpenseRequest request) {
        Optional<SharedWallet> wallet = sharedWalletRepository.findById(walletId);
        if (wallet.isEmpty()) {
            return ResponseEntity.badRequest().body("Wallet not found");
        }

        WalletExpense expense = new WalletExpense();
        expense.setWalletId(walletId);
        expense.setTitle(request.getTitle());
        expense.setAmount(request.getAmount());
        expense.setExpenseDate(request.getExpenseDate() == null ? LocalDate.now() : request.getExpenseDate());
        expense.setCreatedBy(request.getCreatedBy());
        return ResponseEntity.ok(walletExpenseRepository.save(expense));
    }

    @GetMapping("/{walletId}/expenses")
    public List<WalletExpense> getWalletExpenses(@PathVariable Long walletId) {
        List<WalletExpense> expenses = walletExpenseRepository.findByWalletId(walletId);
        expenses.sort(Comparator.comparing(WalletExpense::getExpenseDate));
        return expenses;
    }
}
