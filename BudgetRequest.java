package com.example.expensetracker.dto;

public class BudgetRequest {
    private String username;
    private String yearMonth;
    private double budgetAmount;

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getYearMonth() { return yearMonth; }
    public void setYearMonth(String yearMonth) { this.yearMonth = yearMonth; }

    public double getBudgetAmount() { return budgetAmount; }
    public void setBudgetAmount(double budgetAmount) { this.budgetAmount = budgetAmount; }
}
