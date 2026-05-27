const API_BASE = "http://localhost:8081";
const currentPage = window.location.pathname;

if (currentPage.includes("index.html")) {
  const user = localStorage.getItem("username");
  if (!user) {
    window.location.href = "auth.html";
  }
}

const balance = document.getElementById("balance");
const moneyPlus = document.getElementById("money-plus");
const moneyMinus = document.getElementById("money-minus");
const totalSavings = document.getElementById("total-savings");
const savingsRate = document.getElementById("savings-rate");
const list = document.getElementById("list");
const form = document.getElementById("form");
const text = document.getElementById("text");
const amount = document.getElementById("amount");
const expenseDate = document.getElementById("expense-date");
const fromDate = document.getElementById("from-date");
const toDate = document.getElementById("to-date");
const applyFilterBtn = document.getElementById("apply-filter-btn");
const resetFilterBtn = document.getElementById("reset-filter-btn");
const budgetForm = document.getElementById("budget-form");
const budgetMonth = document.getElementById("budget-month");
const budgetAmount = document.getElementById("budget-amount");
const budgetStatus = document.getElementById("budget-status");
const analyticsMonth = document.getElementById("analytics-month");
const analyticsBtn = document.getElementById("analytics-btn");
const analyticsResult = document.getElementById("analytics-result");
const reportMonth = document.getElementById("report-month");
const reportBtn = document.getElementById("report-btn");
const downloadReportBtn = document.getElementById("download-report-btn");
const reportResult = document.getElementById("report-result");
const walletForm = document.getElementById("wallet-form");
const walletName = document.getElementById("wallet-name");
const walletMembers = document.getElementById("wallet-members");
const walletStatus = document.getElementById("wallet-status");
const walletList = document.getElementById("wallet-list");
const navItems = document.querySelectorAll(".nav-item[data-target]");
const pieChartCanvas = document.getElementById("expensePieChart");
const barChartCanvas = document.getElementById("incomeExpenseBarChart");
const lineChartCanvas = document.getElementById("spendingTrendLineChart");

let transactions = [];
let pieChartInstance;
let barChartInstance;
let lineChartInstance;

const PIE_FALLBACK = {
  labels: ["Food", "Transport", "Shopping", "Bills", "Entertainment"],
  values: [8200, 3400, 5600, 2900, 2100]
};

function setupSidebarNavigation() {
  const sectionIds = [
    "dashboard-section",
    "transactions-section",
    "analytics-section",
    "budget-section"
  ];

  function showSection(sectionId) {
    sectionIds.forEach((id) => {
      const sectionEl = document.getElementById(id);
      if (!sectionEl) return;
      if (id === sectionId) {
        sectionEl.classList.remove("hidden");
      } else {
        sectionEl.classList.add("hidden");
      }
    });

    navItems.forEach((item) => {
      if (item.dataset.target === sectionId) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });

    // Initialize charts only when analytics section is visible.
    if (sectionId === "analytics-section") {
      initializeAnalyticsCharts();
    }
  }

  navItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();
      const targetSection = item.dataset.target;
      if (targetSection) {
        showSection(targetSection);
      }
    });
  });

  showSection("dashboard-section");
}

function getAnalyticsDummyData() {
  return {
    pie: PIE_FALLBACK,
    bar: {
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
      income: [42000, 45000, 47000, 49000, 51000, 53000],
      expense: [32000, 30000, 36000, 34000, 37000, 39000]
    },
    line: {
      labels: ["Week 1", "Week 2", "Week 3", "Week 4"],
      spending: [7000, 8600, 7800, 9200]
    }
  };
}

function normalizeSeries(input) {
  if (Array.isArray(input)) return input;
  if (input && typeof input === "object") return Object.values(input);
  return [];
}

async function fetchAnalyticsData() {
  const username = getCurrentUser();
  const yearMonth = analyticsMonth && analyticsMonth.value
    ? analyticsMonth.value
    : new Date().toISOString().slice(0, 7);

  const [pieRes, barRes, lineRes] = await Promise.all([
    fetch(`${API_BASE}/expenses/${username}/charts/spending-pie?yearMonth=${yearMonth}`),
    fetch(`${API_BASE}/expenses/${username}/charts/monthly-trends?months=6`),
    fetch(`${API_BASE}/expenses/${username}/charts/balance-line`)
  ]);

  if (!pieRes.ok || !barRes.ok || !lineRes.ok) {
    throw new Error("Failed to fetch analytics data");
  }

  const [pieData, barData, lineData] = await Promise.all([
    pieRes.json(),
    barRes.json(),
    lineRes.json()
  ]);

  return {
    pie: {
      labels: normalizeSeries(pieData.labels),
      values: normalizeSeries(pieData.values)
    },
    bar: {
      labels: normalizeSeries(barData.labels),
      income: normalizeSeries(barData.income),
      expense: normalizeSeries(barData.expense)
    },
    line: {
      labels: normalizeSeries(lineData.labels),
      spending: normalizeSeries(lineData.values)
    }
  };
}

function loadPieChart(data) {
  try {
    if (!pieChartCanvas) {
      console.error("[PieChart] Canvas element not found. Expected id: expensePieChart");
      return;
    }
    if (typeof Chart === "undefined") {
      console.error("[PieChart] Chart.js is not loaded");
      return;
    }

    const labels = Array.isArray(data?.labels) && data.labels.length > 0
      ? data.labels
      : PIE_FALLBACK.labels;
    const values = Array.isArray(data?.values) && data.values.length > 0
      ? data.values
      : PIE_FALLBACK.values;

    if (pieChartInstance) pieChartInstance.destroy();

    console.log("[PieChart] Rendering pie chart", { labelsCount: labels.length, valuesCount: values.length });
    pieChartInstance = new Chart(pieChartCanvas, {
      type: "pie",
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: ["#2563eb", "#7c3aed", "#14b8a6", "#f59e0b", "#ef4444"]
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: 6 },
        plugins: {
          legend: { position: "bottom" },
          tooltip: { enabled: true }
        }
      }
    });
  } catch (error) {
    console.error("[PieChart] Failed to render", error);
  }
}

function loadBarChart(data) {
  if (!barChartCanvas || typeof Chart === "undefined") return;
  if (barChartInstance) barChartInstance.destroy();

  barChartInstance = new Chart(barChartCanvas, {
    type: "bar",
    data: {
      labels: data.labels,
      datasets: [
        {
          label: "Income",
          data: data.income,
          backgroundColor: "#22c55e",
          borderRadius: 6
        },
        {
          label: "Expense",
          data: data.expense,
          backgroundColor: "#ef4444",
          borderRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 6 },
      scales: {
        y: { beginAtZero: true }
      },
      plugins: {
        legend: { position: "top" },
        tooltip: { enabled: true }
      }
    }
  });
}

function loadLineChart(data) {
  if (!lineChartCanvas || typeof Chart === "undefined") return;
  if (lineChartInstance) lineChartInstance.destroy();

  lineChartInstance = new Chart(lineChartCanvas, {
    type: "line",
    data: {
      labels: data.labels,
      datasets: [{
        label: "Spending",
        data: data.spending,
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.15)",
        fill: true,
        tension: 0.35,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: 6 },
      scales: {
        y: { beginAtZero: true }
      },
      plugins: {
        legend: { position: "top" },
        tooltip: { enabled: true }
      }
    }
  });
}

async function initializeAnalyticsCharts() {
  try {
    console.log("[Analytics] Initializing charts...");
    console.log("[Analytics] Canvas checks", {
      pie: !!pieChartCanvas,
      bar: !!barChartCanvas,
      line: !!lineChartCanvas,
      chartJsLoaded: typeof Chart !== "undefined"
    });

    const analyticsData = await fetchAnalyticsData();
    loadPieChart(analyticsData.pie);
    loadBarChart(analyticsData.bar);
    loadLineChart(analyticsData.line);
  } catch (error) {
    console.warn("[Analytics] API data fetch failed, using dummy data", error);
    // Fallback keeps charts visible even if backend API is unavailable.
    const analyticsData = getAnalyticsDummyData();
    loadPieChart(analyticsData.pie);
    loadBarChart(analyticsData.bar);
    loadLineChart(analyticsData.line);
  }
}

function getCurrentUser() {
  return localStorage.getItem("username");
}

function formatMoney(value) {
  return `$${Number(value).toFixed(2)}`;
}

function setDefaultDateValues() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const today = now.toISOString().slice(0, 10);
  const monthValue = `${year}-${month}`;

  if (expenseDate) expenseDate.value = today;
  if (budgetMonth) budgetMonth.value = monthValue;
  if (analyticsMonth) analyticsMonth.value = monthValue;
  if (reportMonth) reportMonth.value = monthValue;
}

function setReportMessage(message, isError) {
  reportResult.textContent = message;
  reportResult.classList.remove("danger");
  if (isError) {
    reportResult.classList.add("danger");
  } else {
    localStorage.setItem("lastReportMessage", message);
  }
}

function createTransactionRow(transaction) {
  const sign = transaction.amount < 0 ? "-" : "+";
  const item = document.createElement("li");
  item.classList.add(transaction.amount < 0 ? "minus" : "plus");

  item.innerHTML = `
    <div>
      <strong>${transaction.title}</strong><br />
      <small>${transaction.expenseDate || "No date"}</small>
    </div>
    <div class="action-group">
      <span>${sign}${Math.abs(transaction.amount).toFixed(2)}</span>
      <button class="edit-btn" onclick="editTransaction(${transaction.id})">Edit</button>
      <button class="delete-btn" onclick="removeTransaction(${transaction.id})">Delete</button>
    </div>
  `;
  return item;
}

function renderTransactions() {
  list.innerHTML = "";
  transactions.forEach((t) => {
    list.appendChild(createTransactionRow(t));
  });
}

function updateValues() {
  const amounts = transactions.map((t) => t.amount);
  const total = amounts.reduce((acc, item) => acc + item, 0);
  const income = amounts.filter((item) => item > 0).reduce((acc, item) => acc + item, 0);
  const expense = amounts.filter((item) => item < 0).reduce((acc, item) => acc + item, 0) * -1;
  const savings = income - expense;
  const rate = income === 0 ? 0 : (savings / income) * 100;

  balance.innerText = formatMoney(total);
  moneyPlus.innerText = formatMoney(income);
  moneyMinus.innerText = formatMoney(expense);
  if (totalSavings) {
    totalSavings.innerText = formatMoney(savings);
  }
  if (savingsRate) {
    savingsRate.innerText = `${rate.toFixed(2)}%`;
  }
}

function fetchExpenses(from, to) {
  const username = getCurrentUser();
  let url = `${API_BASE}/expenses/${username}`;
  if (from && to) {
    url += `?from=${from}&to=${to}`;
  }

  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      transactions = data || [];
      renderTransactions();
      updateValues();
      loadBudgetStatus();
    });
}

function addTransaction(e) {
  e.preventDefault();
  if (text.value.trim() === "" || amount.value.trim() === "" || !expenseDate.value) {
    alert("Please add title, amount and date");
    return;
  }

  fetch(`${API_BASE}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: text.value.trim(),
      amount: Number(amount.value),
      username: getCurrentUser(),
      expenseDate: expenseDate.value
    })
  })
    .then((res) => res.json())
    .then(() => {
      text.value = "";
      amount.value = "";
      fetchExpenses(fromDate.value, toDate.value);
    });
}

function removeTransaction(id) {
  fetch(`${API_BASE}/expenses/${id}`, { method: "DELETE" })
    .then(() => fetchExpenses(fromDate.value, toDate.value));
}

function editTransaction(id) {
  const current = transactions.find((t) => t.id === id);
  if (!current) return;

  const newTitle = prompt("Edit title:", current.title);
  if (newTitle === null || newTitle.trim() === "") return;

  const newAmountRaw = prompt("Edit amount:", current.amount);
  if (newAmountRaw === null || newAmountRaw.trim() === "" || Number.isNaN(Number(newAmountRaw))) return;

  const newDate = prompt("Edit date (YYYY-MM-DD):", current.expenseDate || "");
  if (newDate === null || newDate.trim() === "") return;

  fetch(`${API_BASE}/expenses/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: newTitle.trim(),
      amount: Number(newAmountRaw),
      expenseDate: newDate.trim()
    })
  }).then(() => fetchExpenses(fromDate.value, toDate.value));
}

function loadBudgetStatus() {
  if (!budgetMonth.value) return;
  const username = getCurrentUser();
  fetch(`${API_BASE}/budget/${username}?yearMonth=${budgetMonth.value}`)
    .then((res) => res.json())
    .then((data) => {
      budgetStatus.classList.remove("warning", "danger");
      if (!data.hasBudget) {
        budgetStatus.textContent = "No budget set for selected month.";
        return;
      }

      budgetStatus.textContent = `Budget: ${formatMoney(data.budgetAmount)} | Spent: ${formatMoney(data.totalSpending)} | Remaining: ${formatMoney(data.remainingBudget)} | Used: ${data.percentUsed.toFixed(2)}% | Alert: ${data.alertLevel}`;

      if (data.alertLevel === "90%") budgetStatus.classList.add("warning");
      if (data.alertLevel === "100%") budgetStatus.classList.add("danger");
    });
}

function saveBudget(e) {
  e.preventDefault();
  if (!budgetMonth.value || !budgetAmount.value) {
    alert("Please select month and budget amount");
    return;
  }

  fetch(`${API_BASE}/budget`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: getCurrentUser(),
      yearMonth: budgetMonth.value,
      budgetAmount: Number(budgetAmount.value)
    })
  }).then(() => loadBudgetStatus());
}

function loadAnalytics() {
  if (!analyticsMonth.value) {
    alert("Please choose month for analytics");
    return;
  }

  fetch(`${API_BASE}/expenses/${getCurrentUser()}/analytics?yearMonth=${analyticsMonth.value}`)
    .then((res) => res.json())
    .then((data) => {
      analyticsResult.innerHTML = `
        Income: ${formatMoney(data.totalIncome)}<br />
        Expense: ${formatMoney(data.totalExpense)}<br />
        Net Savings: ${formatMoney(data.netSavings)}<br />
        Previous Month Expense: ${formatMoney(data.previousMonthExpense)}<br />
        Expense Change: ${Number(data.expenseChangePercent).toFixed(2)}%
      `;
    });
}

function generateReport() {
  if (!reportMonth.value) {
    alert("Please choose month for report");
    return;
  }

  fetch(`${API_BASE}/expenses/${getCurrentUser()}/report?yearMonth=${reportMonth.value}`)
    .then(async (res) => {
      if (!res.ok) {
        const textError = await res.text();
        throw new Error(textError || "Report generation failed");
      }
      return res.json();
    })
    .then((data) => {
      const message = `Report generated | Entries: ${data.entries} | Income: ${formatMoney(data.income)} | Expense: ${formatMoney(data.expense)} | Net: ${formatMoney(data.netSavings)} | File: ${data.filePath}`;
      setReportMessage(message, false);
    })
    .catch((error) => {
      setReportMessage(error.message, true);
    });
}

function downloadReport() {
  if (!reportMonth.value) {
    alert("Please choose month first");
    return;
  }

  const url = `${API_BASE}/expenses/${getCurrentUser()}/report/download?yearMonth=${reportMonth.value}`;
  window.open(url, "_blank");
}

function createWallet(e) {
  e.preventDefault();
  if (!walletName.value.trim()) {
    alert("Wallet name is required");
    return;
  }

  fetch(`${API_BASE}/wallets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: walletName.value.trim(),
      ownerUsername: getCurrentUser(),
      membersCsv: walletMembers.value.trim()
    })
  })
    .then((res) => res.json())
    .then(() => {
      walletName.value = "";
      walletMembers.value = "";
      walletStatus.textContent = "Shared wallet created.";
      loadWallets();
    });
}

function loadWallets() {
  fetch(`${API_BASE}/wallets/${getCurrentUser()}`)
    .then((res) => res.json())
    .then((wallets) => {
      walletList.innerHTML = "";
      if (!wallets || wallets.length === 0) {
        walletStatus.textContent = "No shared wallets found.";
        return;
      }

      walletStatus.textContent = `${wallets.length} shared wallet(s) loaded.`;
      wallets.forEach((w) => {
        const li = document.createElement("li");
        li.innerHTML = `
          <div>
            <strong>${w.name}</strong><br />
            <small>Owner: ${w.ownerUsername} | Members: ${w.membersCsv || "-"}</small>
          </div>
          <div class="action-group">
            <button class="btn secondary-btn" type="button" onclick="viewWalletExpenses(${w.id})">View</button>
            <button class="btn" type="button" onclick="addWalletExpense(${w.id})">Add Expense</button>
          </div>
        `;
        walletList.appendChild(li);
      });
    });
}

function viewWalletExpenses(walletId) {
  fetch(`${API_BASE}/wallets/${walletId}/expenses`)
    .then((res) => res.json())
    .then((data) => {
      const lines = (data || []).map((x) => `${x.expenseDate} | ${x.title} | ${x.amount} | by ${x.createdBy}`);
      alert(lines.length ? lines.join("\n") : "No wallet expenses yet.");
    });
}

function addWalletExpense(walletId) {
  const title = prompt("Expense title:");
  if (!title || !title.trim()) return;
  const amountRaw = prompt("Amount (negative for expense, positive for contribution):", "-100");
  if (!amountRaw || Number.isNaN(Number(amountRaw))) return;
  const expenseDateValue = prompt("Date (YYYY-MM-DD):", new Date().toISOString().slice(0, 10));
  if (!expenseDateValue) return;

  fetch(`${API_BASE}/wallets/${walletId}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: title.trim(),
      amount: Number(amountRaw),
      expenseDate: expenseDateValue,
      createdBy: getCurrentUser()
    })
  }).then(() => alert("Wallet expense added"));
}

function applyFilter() {
  if (!fromDate.value || !toDate.value) {
    alert("Select both from and to date");
    return;
  }
  fetchExpenses(fromDate.value, toDate.value);
}

function resetFilter() {
  fromDate.value = "";
  toDate.value = "";
  fetchExpenses();
}

function logout() {
  localStorage.removeItem("username");
  window.location.href = "auth.html";
}

if (form) form.addEventListener("submit", addTransaction);
if (budgetForm) budgetForm.addEventListener("submit", saveBudget);
if (applyFilterBtn) applyFilterBtn.addEventListener("click", applyFilter);
if (resetFilterBtn) resetFilterBtn.addEventListener("click", resetFilter);
if (analyticsBtn) {
  analyticsBtn.addEventListener("click", () => {
    loadAnalytics();
    initializeAnalyticsCharts();
  });
}
if (reportBtn) reportBtn.addEventListener("click", generateReport);
if (downloadReportBtn) downloadReportBtn.addEventListener("click", downloadReport);
if (walletForm) walletForm.addEventListener("submit", createWallet);
if (budgetMonth) budgetMonth.addEventListener("change", loadBudgetStatus);

window.editTransaction = editTransaction;
window.removeTransaction = removeTransaction;
window.logout = logout;
window.viewWalletExpenses = viewWalletExpenses;
window.addWalletExpense = addWalletExpense;

window.onload = function () {
  setupSidebarNavigation();
  setDefaultDateValues();
  const lastReportMessage = localStorage.getItem("lastReportMessage");
  if (lastReportMessage) {
    reportResult.textContent = lastReportMessage;
  }
  fetchExpenses();
  loadBudgetStatus();
  loadWallets();
};