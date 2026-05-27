package com.example.expensetracker.dto;

import java.time.LocalDate;

public class ExpenseUpdateRequest {
    private String title;
    private double amount;
    private LocalDate expenseDate;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public double getAmount() { return amount; }
    public void setAmount(double amount) { this.amount = amount; }

    public LocalDate getExpenseDate() { return expenseDate; }
    public void setExpenseDate(LocalDate expenseDate) { this.expenseDate = expenseDate; }
}
