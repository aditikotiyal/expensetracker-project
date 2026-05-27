package com.example.expensetracker.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.example.expensetracker.model.Expense;
import java.time.LocalDate;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {

    List<Expense> findByUsername(String username);
    List<Expense> findByUsernameAndExpenseDateBetween(String username, LocalDate from, LocalDate to);
    List<Expense> findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(String username, LocalDate from, LocalDate to);
}