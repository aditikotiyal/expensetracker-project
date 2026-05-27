package com.example.expensetracker.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.expensetracker.dto.ExpenseUpdateRequest;
import com.example.expensetracker.model.Expense;
import com.example.expensetracker.repository.ExpenseRepository;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.net.MalformedURLException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

@RestController
@RequestMapping("/expenses")
@CrossOrigin(origins = "*")
public class ExpenseController {

    @Autowired
    private ExpenseRepository expenseRepository;

    private Path buildReportFile(String username, String yearMonth) {
        return Paths.get("reports").resolve(username + "-" + yearMonth + "-report.csv");
    }

    @PostMapping
    public Expense addExpense(@RequestBody Expense expense) {
        if (expense.getExpenseDate() == null) {
            expense.setExpenseDate(LocalDate.now());
        }
        return expenseRepository.save(expense);
    }

    @GetMapping("/{username}")
    public List<Expense> getUserExpenses(
            @PathVariable String username,
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to
    ) {
        if (from != null && to != null) {
            return expenseRepository
                    .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(username, from, to);
        }

        return expenseRepository.findByUsername(username);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateExpense(@PathVariable Long id, @RequestBody ExpenseUpdateRequest request) {
        Optional<Expense> optionalExpense = expenseRepository.findById(id);
        if (optionalExpense.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Expense not found");
        }

        Expense expense = optionalExpense.get();
        expense.setTitle(request.getTitle());
        expense.setAmount(request.getAmount());
        expense.setExpenseDate(request.getExpenseDate() == null ? LocalDate.now() : request.getExpenseDate());

        return ResponseEntity.ok(expenseRepository.save(expense));
    }

    @DeleteMapping("/{id}")
    public void deleteExpense(@PathVariable Long id) {
        expenseRepository.deleteById(id);
    }

    @GetMapping("/{username}/analytics")
    public Map<String, Object> getMonthlyAnalytics(
            @PathVariable String username,
            @RequestParam String yearMonth
    ) {
        YearMonth current = YearMonth.parse(yearMonth);
        YearMonth previous = current.minusMonths(1);

        List<Expense> currentMonthExpenses = expenseRepository
                .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                        username, current.atDay(1), current.atEndOfMonth());

        List<Expense> previousMonthExpenses = expenseRepository
                .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                        username, previous.atDay(1), previous.atEndOfMonth());

        double totalIncome = currentMonthExpenses.stream()
                .mapToDouble(Expense::getAmount)
                .filter(a -> a > 0)
                .sum();

        double totalExpense = currentMonthExpenses.stream()
                .mapToDouble(Expense::getAmount)
                .filter(a -> a < 0)
                .map(Math::abs)
                .sum();

        double previousTotalExpense = previousMonthExpenses.stream()
                .mapToDouble(Expense::getAmount)
                .filter(a -> a < 0)
                .map(Math::abs)
                .sum();

        double expenseChangePercent = previousTotalExpense == 0
                ? (totalExpense == 0 ? 0 : 100)
                : ((totalExpense - previousTotalExpense) / previousTotalExpense) * 100;

        Map<String, Object> response = new HashMap<>();
        response.put("yearMonth", yearMonth);
        response.put("totalIncome", totalIncome);
        response.put("totalExpense", totalExpense);
        response.put("netSavings", totalIncome - totalExpense);
        response.put("previousMonthExpense", previousTotalExpense);
        response.put("expenseChangePercent", expenseChangePercent);
        return response;
    }

    @GetMapping("/{username}/report")
    public ResponseEntity<?> generateMonthlyReport(
            @PathVariable String username,
            @RequestParam String yearMonth
    ) {
        YearMonth ym = YearMonth.parse(yearMonth);
        List<Expense> monthExpenses = expenseRepository
                .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                        username, ym.atDay(1), ym.atEndOfMonth());

        monthExpenses.sort(Comparator.comparing(
                expense -> expense.getExpenseDate() == null ? LocalDate.MIN : expense.getExpenseDate()
        ));

        double income = monthExpenses.stream().mapToDouble(Expense::getAmount).filter(a -> a > 0).sum();
        double expense = monthExpenses.stream().mapToDouble(Expense::getAmount).filter(a -> a < 0).map(Math::abs).sum();
        double net = income - expense;

        Path reportsDir = Paths.get("reports");
        Path reportFile = buildReportFile(username, yearMonth);

        StringBuilder csv = new StringBuilder();
        csv.append("Date,Title,Amount,Type\n");
        for (Expense item : monthExpenses) {
            String type = item.getAmount() < 0 ? "Expense" : "Income";
            String safeDate = item.getExpenseDate() == null ? "" : item.getExpenseDate().toString();
            String safeTitle = item.getTitle() == null ? "" : item.getTitle().replace(",", " ");
            csv.append(safeDate).append(",")
               .append(safeTitle).append(",")
               .append(item.getAmount()).append(",")
               .append(type).append("\n");
        }
        csv.append("\nTotal Income,").append(income).append("\n");
        csv.append("Total Expense,").append(expense).append("\n");
        csv.append("Net Savings,").append(net).append("\n");

        try {
            Files.createDirectories(reportsDir);
            Files.writeString(reportFile, csv.toString());
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to generate report file");
        }

        Map<String, Object> result = new HashMap<>();
        result.put("message", "Report generated");
        result.put("filePath", reportFile.toAbsolutePath().toString());
        result.put("income", income);
        result.put("expense", expense);
        result.put("netSavings", net);
        result.put("entries", monthExpenses.size());
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{username}/report/download")
    public ResponseEntity<?> downloadMonthlyReport(
            @PathVariable String username,
            @RequestParam String yearMonth
    ) {
        Path reportFile = buildReportFile(username, yearMonth);
        if (!Files.exists(reportFile)) {
            generateMonthlyReport(username, yearMonth);
        }

        try {
            if (!Files.exists(reportFile)) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Report file not found");
            }

            Resource resource = new UrlResource(reportFile.toUri());
            if (!resource.exists()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Report file not found");
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("text/csv"))
                    .header(HttpHeaders.CONTENT_DISPOSITION,
                            "attachment; filename=\"" + reportFile.getFileName().toString() + "\"")
                    .body(resource);
        } catch (MalformedURLException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to load report file");
        }
    }

    @GetMapping("/{username}/charts/spending-pie")
    public Map<String, Object> getSpendingPieData(
            @PathVariable String username,
            @RequestParam String yearMonth
    ) {
        YearMonth ym = YearMonth.parse(yearMonth);
        List<Expense> monthExpenses = expenseRepository
                .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                        username, ym.atDay(1), ym.atEndOfMonth());

        Map<String, Double> categoryTotals = new TreeMap<>();
        for (Expense e : monthExpenses) {
            if (e.getAmount() >= 0) continue;
            String category = (e.getTitle() == null || e.getTitle().isBlank()) ? "Other" : e.getTitle();
            categoryTotals.put(category, categoryTotals.getOrDefault(category, 0.0) + Math.abs(e.getAmount()));
        }

        Map<String, Object> response = new HashMap<>();
        response.put("labels", categoryTotals.keySet());
        response.put("values", categoryTotals.values());
        return response;
    }

    @GetMapping("/{username}/charts/monthly-trends")
    public Map<String, Object> getMonthlyTrendsData(
            @PathVariable String username,
            @RequestParam(defaultValue = "6") int months
    ) {
        YearMonth current = YearMonth.now();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");

        Map<String, Double> incomeSeries = new TreeMap<>();
        Map<String, Double> expenseSeries = new TreeMap<>();

        for (int i = months - 1; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            List<Expense> expenses = expenseRepository
                    .findByUsernameAndExpenseDateGreaterThanEqualAndExpenseDateLessThanEqual(
                            username, ym.atDay(1), ym.atEndOfMonth());
            double income = expenses.stream().mapToDouble(Expense::getAmount).filter(a -> a > 0).sum();
            double expense = expenses.stream().mapToDouble(Expense::getAmount).filter(a -> a < 0).map(Math::abs).sum();
            String label = ym.format(formatter);
            incomeSeries.put(label, income);
            expenseSeries.put(label, expense);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("labels", incomeSeries.keySet());
        response.put("income", incomeSeries.values());
        response.put("expense", expenseSeries.values());
        return response;
    }

    @GetMapping("/{username}/charts/balance-line")
    public Map<String, Object> getBalanceLineData(@PathVariable String username) {
        List<Expense> allExpenses = expenseRepository.findByUsername(username);
        allExpenses.sort(Comparator.comparing(
                e -> e.getExpenseDate() == null ? LocalDate.MIN : e.getExpenseDate()
        ));

        Map<String, Double> runningByDate = new TreeMap<>();
        double running = 0;
        for (Expense e : allExpenses) {
            running += e.getAmount();
            String key = e.getExpenseDate() == null ? "Unknown" : e.getExpenseDate().toString();
            runningByDate.put(key, running);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("labels", runningByDate.keySet());
        response.put("values", runningByDate.values());
        return response;
    }
}