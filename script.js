
// ======================================
// INCOME & EXPENSE TRACKER
// ======================================

// Get HTML elements
const transactionForm = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const totalIncomeElement = document.getElementById("total-income");
const totalExpensesElement = document.getElementById("total-expenses");
const balanceElement = document.getElementById("balance");

const transactionList = document.getElementById("transaction-list");
const emptyState = document.getElementById("empty-state");
const errorMessage = document.getElementById("error-message");

const filterInput = document.getElementById("filter");
const themeToggle = document.getElementById("theme-toggle");

// ======================================
// LOCAL STORAGE
// ======================================

const STORAGE_KEY = "incomeExpenseTransactions";

function loadTransactions() {
    try {
        const savedData = localStorage.getItem(STORAGE_KEY);

        if (!savedData) {
            return [];
        }

        const parsedData = JSON.parse(savedData);

        if (!Array.isArray(parsedData)) {
            return [];
        }

        return parsedData.filter(transaction =>
            transaction &&
            typeof transaction.id === "string" &&
            typeof transaction.description === "string" &&
            Number.isFinite(transaction.amount) &&
            transaction.amount > 0 &&
            ["income", "expense"].includes(transaction.type) &&
            typeof transaction.category === "string" &&
            typeof transaction.date === "string"
        );
    } catch (error) {
        console.error("Unable to load transactions:", error);
        return [];
    }
}

let transactions = loadTransactions();

function saveTransactions() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );
    } catch (error) {
        console.error("Unable to save transactions:", error);
        errorMessage.textContent =
            "Unable to save data. Check your browser storage.";
    }
}

// ======================================
// SET TODAY'S DATE
// ======================================

const today = new Date();

const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.value = todayString;
dateInput.max = todayString;

// ======================================
// ADD TRANSACTION
// ======================================

transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    errorMessage.textContent = "";

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validate inputs

    if (
        !description ||
        !amountInput.value ||
        !type ||
        !category ||
        !date
    ) {
        errorMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        errorMessage.textContent =
            "Amount must be a positive number.";
        return;
    }

    if (amount > 1000000000000) {
        errorMessage.textContent = "Amount is too large.";
        return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        errorMessage.textContent = "Please enter a valid date.";
        return;
    }

    const selectedDate = new Date(date + "T00:00:00");

    if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate > new Date(todayString + "T00:00:00")
    ) {
        errorMessage.textContent =
            "Please enter a valid date not in the future.";
        return;
    }

    // Create transaction object

    const transaction = {
        id: crypto.randomUUID(),
        description: description,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    // Add transaction

    transactions.push(transaction);

    saveTransactions();

    renderTransactions();

    updateSummary();

    // Reset form

    transactionForm.reset();

    dateInput.value = todayString;

    errorMessage.textContent = "";

});

// ======================================
// DISPLAY TRANSACTIONS
// ======================================

function renderTransactions() {

    transactionList.replaceChildren();

    const selectedFilter = filterInput.value;

    const filteredTransactions = transactions
        .filter(transaction => {
            if (selectedFilter === "all") {
                return true;
            }

            return transaction.type === selectedFilter;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

    // Show empty state

    emptyState.style.display =
        filteredTransactions.length === 0 ? "block" : "none";

    filteredTransactions.forEach(transaction => {

        const row = document.createElement("tr");

        const descriptionCell = document.createElement("td");
        descriptionCell.textContent = transaction.description;

        const categoryCell = document.createElement("td");
        categoryCell.textContent = transaction.category;

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(transaction.date);

        const typeCell = document.createElement("td");
        typeCell.textContent =
            transaction.type === "income" ? "Income" : "Expense";

        typeCell.className =
            transaction.type === "income"
                ? "type-income"
                : "type-expense";

        const amountCell = document.createElement("td");

        amountCell.textContent =
            (transaction.type === "income" ? "+ " : "- ") +
            formatCurrency(transaction.amount);

        amountCell.className =
            transaction.type === "income"
                ? "amount-income"
                : "amount-expense";

        const actionCell = document.createElement("td");

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.type = "button";
        deleteButton.dataset.id = transaction.id;
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${transaction.description}`
        );

        actionCell.appendChild(deleteButton);

        row.append(
            descriptionCell,
            categoryCell,
            dateCell,
            typeCell,
            amountCell,
            actionCell
        );

        transactionList.appendChild(row);

    });

}

// ======================================
// DELETE TRANSACTION
// ======================================

transactionList.addEventListener("click", function(event) {

    const deleteButton = event.target.closest(".delete-btn");

    if (!deleteButton) {
        return;
    }

    const transactionId = deleteButton.dataset.id;

    transactions = transactions.filter(
        transaction => transaction.id !== transactionId
    );

    saveTransactions();

    renderTransactions();

    updateSummary();

});

// ======================================
// CALCULATE TOTAL INCOME,
// TOTAL EXPENSES AND BALANCE
// ======================================

function updateSummary() {

    const totalIncome = transactions
        .filter(transaction => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const totalExpenses = transactions
        .filter(transaction => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amount, 0);

    const balance = totalIncome - totalExpenses;

    totalIncomeElement.textContent =
        formatCurrency(totalIncome);

    totalExpensesElement.textContent =
        formatCurrency(totalExpenses);

    balanceElement.textContent =
        formatCurrency(balance);

}

// ======================================
// FORMAT CURRENCY
// ======================================

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    }).format(amount);

}

// ======================================
// FORMAT DATE
// ======================================

function formatDate(date) {

    const [year, month, day] = date.split("-");

    return `${day}-${month}-${year}`;

}

// ======================================
// FILTER TRANSACTIONS
// ======================================

filterInput.addEventListener("change", function() {

    renderTransactions();

});

// ======================================
// DARK / LIGHT MODE
// ======================================

let darkMode = localStorage.getItem("expenseTrackerTheme") === "dark";

function applyTheme() {

    document.body.classList.toggle("dark-mode", darkMode);

    themeToggle.textContent =
        darkMode ? "☀️ Light Mode" : "🌙 Dark Mode";

}

themeToggle.addEventListener("click", function() {

    darkMode = !darkMode;

    localStorage.setItem(
        "expenseTrackerTheme",
        darkMode ? "dark" : "light"
    );

    applyTheme();

});

// ======================================
// INITIALIZE APPLICATION
// ======================================

function initializeApp() {

    applyTheme();

    renderTransactions();

    updateSummary();

}

initializeApp();
