package com.example.expensetracker.controller;

import com.example.expensetracker.dto.BudgetRequest;
import com.example.expensetracker.model.Expense;
import com.example.expensetracker.model.MonthlyBudget;
import com.example.expensetracker.repository.ExpenseRepository;
import com.example.expensetracker.repository.MonthlyBudgetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/budget")
@CrossOrigin(origins = "*")
public class BudgetController {

    @Autowired
    private MonthlyBudgetRepository monthlyBudgetRepository;

    @Autowired
    private ExpenseRepository expenseRepository;

    @PostMapping
    public ResponseEntity<?> setBudget(@RequestBody BudgetRequest request) {
        Optional<MonthlyBudget> existing = monthlyBudgetRepository
                .findByUsernameAndYearMonth(request.getUsername(), request.getYearMonth());

        MonthlyBudget budget = existing.orElseGet(MonthlyBudget::new);
        budget.setUsername(request.getUsername());
        budget.setYearMonth(request.getYearMonth());
        budget.setBudgetAmount(request.getBudgetAmount());

        monthlyBudgetRepository.save(budget);
        return ResponseEntity.ok("Budget saved");
    }

    @GetMapping("/{username}")
    public ResponseEntity<?> getBudgetStatus(
            @PathVariable String username,
            @RequestParam String yearMonth
    ) {
        Optional<MonthlyBudget> budgetOpt = monthlyBudgetRepository.findByUsernameAndYearMonth(username, yearMonth);
        if (budgetOpt.isEmpty()) {
            return ResponseEntity.ok(Map.of("hasBudget", false, "message", "No budget set"));
        }

        MonthlyBudget budget = budgetOpt.get();
        YearMonth ym = YearMonth.parse(yearMonth);

        List<Expense> monthExpenses = expenseRepository
                .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                        username, ym.atDay(1), ym.atEndOfMonth());

        double totalSpending = monthExpenses.stream()
                .mapToDouble(Expense::getAmount)
                .filter(a -> a < 0)
                .map(Math::abs)
                .sum();

        double percentUsed = budget.getBudgetAmount() == 0
                ? 0
                : (totalSpending / budget.getBudgetAmount()) * 100;

        String alert = "SAFE";
        if (percentUsed >= 100) {
            alert = "100%";
        } else if (percentUsed >= 90) {
            alert = "90%";
        } else if (percentUsed >= 50) {
            alert = "50%";
        }

        Map<String, Object> response = new HashMap<>();
        response.put("hasBudget", true);
        response.put("yearMonth", yearMonth);
        response.put("budgetAmount", budget.getBudgetAmount());
        response.put("totalSpending", totalSpending);
        response.put("remainingBudget", budget.getBudgetAmount() - totalSpending);
        response.put("percentUsed", percentUsed);
        response.put("alertLevel", alert);

        return ResponseEntity.ok(response);
    }
}
