// =========================================================
// SABİTLER VE UYGULAMA DURUMU (STATE)
// =========================================================
const STORAGE_TRANSACTIONS = "butce_islemler";
const STORAGE_LIMITS = "butce_limitler";

const CATEGORY_LABELS = {
  maas: "Maaş",
  "ek-gelir": "Ek Gelir",
  market: "Market",
  fatura: "Fatura",
  ulasim: "Ulaşım",
  eglence: "Eğlence",
  saglik: "Sağlık",
  diger: "Diğer"
};

const INCOME_CATEGORIES = ["maas", "ek-gelir"];
const EXPENSE_CATEGORIES = ["market", "fatura", "ulasim", "eglence", "saglik", "diger"];

let transactions = [];
let limits = {};
let editingId = null;
let sortState = { key: "date", direction: "desc" }; // 'asc' | 'desc' | null

// =========================================================
// DOM ELEMANLARI
// =========================================================
// Üst bar
const btnLoadDemo = document.getElementById("btn-load-demo");
const btnResetData = document.getElementById("btn-reset-data");
const btnPrevMonth = document.getElementById("btn-prev-month");
const inputMonth = document.getElementById("input-month");
const btnNextMonth = document.getElementById("btn-next-month");

// Özet kartları
const cardBalance = document.getElementById("card-balance");
const totalBalanceEl = document.getElementById("total-balance");
const balanceMetaEl = document.getElementById("balance-meta");
const totalIncomeEl = document.getElementById("total-income");
const incomeCountEl = document.getElementById("income-count");
const totalExpenseEl = document.getElementById("total-expense");
const expenseCountEl = document.getElementById("expense-count");

// Aylık bütçe çubuğu
const overallBudgetEl = document.getElementById("overall-budget");
const overallBudgetPercentEl = document.getElementById("overall-budget-percent");
const overallBudgetRemainingEl = document.getElementById("overall-budget-remaining");
const overallBudgetProgressEl = document.getElementById("overall-budget-progress");
const overallBudgetBarEl = document.getElementById("overall-budget-bar");
const overallBudgetTextEl = document.getElementById("overall-budget-text");

// Düzenleme bandı
const editModeBanner = document.getElementById("edit-mode-banner");
const editModeLabel = document.getElementById("edit-mode-label");
const btnCancelEdit = document.getElementById("btn-cancel-edit");

// Filtre ve tablo
const filterForm = document.getElementById("filter-form");
const filterSearch = document.getElementById("filter-search");
const filterType = document.getElementById("filter-type");
const filterCategory = document.getElementById("filter-category");
const filterDateFrom = document.getElementById("filter-date-from");
const filterDateTo = document.getElementById("filter-date-to");
const btnClearFilters = document.getElementById("btn-clear-filters");
const sortDateBtn = document.getElementById("sort-date");
const sortAmountBtn = document.getElementById("sort-amount");
const transactionTbody = document.getElementById("transaction-tbody");
const transactionCountEl = document.getElementById("transaction-count");
const emptyStateEl = document.getElementById("empty-state");
const emptyStateTitleEl = document.getElementById("empty-state-title");
const emptyStateTextEl = document.getElementById("empty-state-text");

// İşlem formu
const transactionFormSection = document.getElementById("transaction-form-section");
const transactionForm = document.getElementById("transaction-form");
const txTypeIncome = document.getElementById("tx-type-income");
const txTypeExpense = document.getElementById("tx-type-expense");
const txAmount = document.getElementById("tx-amount");
const txDate = document.getElementById("tx-date");
const txCategory = document.getElementById("tx-category");
const txCategoryIncomeGroup = document.getElementById("tx-category-income-group");
const txCategoryExpenseGroup = document.getElementById("tx-category-expense-group");
const txDescription = document.getElementById("tx-description");
const btnAddTransaction = document.getElementById("btn-add-transaction");
const btnResetTransaction = document.getElementById("btn-reset-transaction");
const formErrorEl = document.getElementById("form-error");

// Kategori limitleri
const limitForm = document.getElementById("limit-form");
const limitCategory = document.getElementById("limit-category");
const limitAmount = document.getElementById("limit-amount");
const limitListEl = document.getElementById("limit-list");
const limitCountEl = document.getElementById("limit-count");
const limitEmptyEl = document.getElementById("limit-empty");
const alertContainerEl = document.getElementById("alert-container");

// =========================================================
// YARDIMCI FONKSİYONLAR
// =========================================================
function formatCurrency(amount) {
  return (
    "₺" +
    Number(amount || 0).toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  );
}

function formatDateTR(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  return `${d}.${m}.${y}`;
}

function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getCurrentMonthISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function saveToStorage() {
  localStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(transactions));
  localStorage.setItem(STORAGE_LIMITS, JSON.stringify(limits));
}

function loadFromStorage() {
  try {
    const savedTx = localStorage.getItem(STORAGE_TRANSACTIONS);
    const savedLimits = localStorage.getItem(STORAGE_LIMITS);
    transactions = savedTx ? JSON.parse(savedTx) : [];
    limits = savedLimits ? JSON.parse(savedLimits) : {};
  } catch (err) {
    transactions = [];
    limits = {};
  }
}

function setFieldError(inputId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(`${inputId}-error`);
  if (input) input.classList.toggle("is-invalid", Boolean(message));
  if (errorEl) {
    errorEl.textContent = message || "";
    errorEl.hidden = !message;
  }
}

function clearTransactionErrors() {
  ["tx-type", "tx-amount", "tx-date", "tx-category", "tx-description"].forEach((id) =>
    setFieldError(id, "")
  );
  formErrorEl.textContent = "";
  formErrorEl.hidden = true;
}

function clearLimitErrors() {
  setFieldError("limit-category", "");
  setFieldError("limit-amount", "");
}

function updateCategoryOptions() {
  const isIncome = txTypeIncome.checked;
  txCategoryIncomeGroup.hidden = !isIncome;
  txCategoryIncomeGroup.disabled = !isIncome;
  txCategoryExpenseGroup.hidden = isIncome;
  txCategoryExpenseGroup.disabled = isIncome;

  const selectedOption = txCategory.options[txCategory.selectedIndex];
  if (selectedOption && selectedOption.parentElement && selectedOption.parentElement.disabled) {
    txCategory.value = "";
  }
}

function updateFilterCategoryOptions() {
  const typeVal = filterType.value;
  let allowedCategories = INCOME_CATEGORIES.concat(EXPENSE_CATEGORIES);
  if (typeVal === "gelir") {
    allowedCategories = INCOME_CATEGORIES;
  } else if (typeVal === "gider") {
    allowedCategories = EXPENSE_CATEGORIES;
  }

  Array.from(filterCategory.options).forEach((option) => {
    if (option.value === "all") {
      option.hidden = false;
      option.disabled = false;
      return;
    }
    const isAllowed = allowedCategories.includes(option.value);
    option.hidden = !isAllowed;
    option.disabled = !isAllowed;
  });

  const selectedOption = filterCategory.options[filterCategory.selectedIndex];
  if (selectedOption && selectedOption.disabled) {
    filterCategory.value = "all";
  }
}

// =========================================================
// FİLTRELEME VE SIRALAMA
// =========================================================
function getMonthlyTransactions() {
  const selectedMonth = inputMonth.value;
  if (!selectedMonth) return [...transactions];
  return transactions.filter((tx) => tx.date && tx.date.startsWith(selectedMonth));
}

function getFilteredAndSortedTransactions() {
  let list = getMonthlyTransactions();

  const searchVal = filterSearch.value.trim().toLowerCase();
  const typeVal = filterType.value;
  const catVal = filterCategory.value;
  const dateFrom = filterDateFrom.value;
  const dateTo = filterDateTo.value;

  if (searchVal) {
    list = list.filter((tx) =>
      (tx.description || "").toLowerCase().includes(searchVal)
    );
  }
  if (typeVal !== "all") {
    list = list.filter((tx) => tx.type === typeVal);
  }
  if (catVal !== "all") {
    list = list.filter((tx) => tx.category === catVal);
  }
  if (dateFrom) {
    list = list.filter((tx) => tx.date >= dateFrom);
  }
  if (dateTo) {
    list = list.filter((tx) => tx.date <= dateTo);
  }

  // Sıralama
  if (sortState.key && sortState.direction) {
    const dir = sortState.direction === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sortState.key === "date") {
        return a.date.localeCompare(b.date) * dir;
      }
      if (sortState.key === "amount") {
        return (a.amount - b.amount) * dir;
      }
      return 0;
    });
  }

  return list;
}

// =========================================================
// EKRAN GÜNCELLEME (RENDER) FONKSİYONLARI
// =========================================================
function renderSummary(monthlyTx) {
  let totalIncome = 0;
  let incomeCount = 0;
  let totalExpense = 0;
  let expenseCount = 0;

  monthlyTx.forEach((tx) => {
    if (tx.type === "gelir") {
      totalIncome += tx.amount;
      incomeCount++;
    } else {
      totalExpense += tx.amount;
      expenseCount++;
    }
  });

  const balance = totalIncome - totalExpense;

  totalIncomeEl.textContent = formatCurrency(totalIncome);
  incomeCountEl.textContent = `${incomeCount} işlem`;

  totalExpenseEl.textContent = formatCurrency(totalExpense);
  expenseCountEl.textContent = `${expenseCount} işlem`;

  const formattedBalance =
    balance < 0
      ? `−${formatCurrency(Math.abs(balance))}`
      : formatCurrency(balance);
  totalBalanceEl.textContent = formattedBalance;
  cardBalance.classList.toggle("is-negative", balance < 0);

  if (monthlyTx.length === 0) {
    balanceMetaEl.textContent = "Bu ay için henüz kayıt yok";
  } else if (balance < 0) {
    balanceMetaEl.textContent = "Giderler gelirleri aştı";
  } else {
    balanceMetaEl.textContent = `${monthlyTx.length} işlem üzerinden hesaplandı`;
  }

  return { totalIncome, totalExpense };
}

function renderOverallBudget(totalExpense) {
  const totalLimit = Object.values(limits).reduce((sum, val) => sum + Number(val || 0), 0);

  overallBudgetEl.classList.remove("is-warning", "is-danger");

  if (totalLimit <= 0) {
    overallBudgetPercentEl.textContent = "%0";
    overallBudgetRemainingEl.textContent = "Limit tanımlanmadı";
    overallBudgetProgressEl.setAttribute("aria-valuenow", "0");
    overallBudgetBarEl.style.width = "0%";
    overallBudgetTextEl.textContent = `${formatCurrency(totalExpense)} / ${formatCurrency(0)}`;
    return;
  }

  const ratio = totalExpense / totalLimit;
  const percent = Math.floor(ratio * 100);
  const clampedPercent = Math.min(percent, 100);
  const diff = totalLimit - totalExpense;

  overallBudgetPercentEl.textContent = `%${percent}`;
  overallBudgetProgressEl.setAttribute("aria-valuenow", String(clampedPercent));
  overallBudgetBarEl.style.width = `${clampedPercent}%`;
  overallBudgetTextEl.textContent = `${formatCurrency(totalExpense)} / ${formatCurrency(totalLimit)}`;

  if (diff >= 0) {
    overallBudgetRemainingEl.textContent = `${formatCurrency(diff)} kaldı`;
  } else {
    overallBudgetRemainingEl.textContent = `${formatCurrency(Math.abs(diff))} aşıldı`;
  }

  if (totalExpense >= totalLimit) {
    overallBudgetEl.classList.add("is-danger");
  } else if (ratio >= 0.8) {
    overallBudgetEl.classList.add("is-warning");
  }
}

function renderTable(filteredTx, hasMonthlyData) {
  transactionTbody.innerHTML = "";
  transactionCountEl.textContent = `${filteredTx.length} kayıt`;

  if (filteredTx.length === 0) {
    emptyStateEl.hidden = false;
    if (hasMonthlyData) {
      emptyStateTitleEl.textContent = "Eşleşen kayıt bulunamadı";
      emptyStateTextEl.textContent =
        "Seçili filtre kriterlerine uygun işlem yok. Filtreleri temizleyerek tüm kayıtları görebilirsiniz.";
    } else {
      emptyStateTitleEl.textContent = "Henüz işlem yok";
      emptyStateTextEl.textContent =
        "Bu ay veya seçili filtreler için kayıt bulunamadı. Yeni bir işlem ekleyin ya da üst bardan Demo Verisi Yükle ile örnek verileri görün.";
    }
    return;
  }

  emptyStateEl.hidden = true;

  const rowTemplate = document.getElementById("tpl-transaction-row");

  filteredTx.forEach((tx) => {
    const isIncome = tx.type === "gelir";
    // Şablon satırını kopyala: badge ve renk sınıfları satıra göre hazır gelir
    const sourceRow = rowTemplate.content.querySelector(isIncome ? ".row-income" : ".row-expense");
    const tr = sourceRow.cloneNode(true);

    tr.dataset.id = tx.id;
    if (editingId === tx.id) tr.classList.add("is-editing");

    const sign = isIncome ? "+" : "−";
    const catLabel = CATEGORY_LABELS[tx.category] || tx.category;
    const desc = tx.description || "-";

    tr.querySelector(".cell-date").textContent = formatDateTR(tx.date);
    tr.cells[2].textContent = catLabel;
    const descCell = tr.querySelector(".cell-description");
    descCell.textContent = desc;
    descCell.title = desc;
    tr.querySelector(".col-amount").textContent = `${sign}${formatCurrency(tx.amount)}`;

    transactionTbody.appendChild(tr);
  });
}

function renderLimitsAndAlerts(monthlyTx) {
  limitListEl.innerHTML = "";
  alertContainerEl.innerHTML = "";

  const limitEntries = Object.entries(limits).filter(([, val]) => Number(val) > 0);
  limitCountEl.textContent = `${limitEntries.length} kategori`;

  if (limitEntries.length === 0) {
    limitEmptyEl.hidden = false;
    return;
  }

  limitEmptyEl.hidden = true;

  // Seçili aydaki kategori bazlı gider toplamları
  const expenseByCategory = {};
  monthlyTx.forEach((tx) => {
    if (tx.type === "gider") {
      expenseByCategory[tx.category] = (expenseByCategory[tx.category] || 0) + tx.amount;
    }
  });

  const limitTemplate = document.getElementById("tpl-limit-item");
  const alertsTemplate = document.getElementById("tpl-alerts");

  limitEntries.forEach(([cat, limitVal]) => {
    const spent = expenseByCategory[cat] || 0;
    const ratio = spent / limitVal;
    const percent = Math.floor(ratio * 100);
    const clampedPercent = Math.min(percent, 100);
    const diff = limitVal - spent;
    const catLabel = CATEGORY_LABELS[cat] || cat;

    // Normal şablon öğesini kopyala: sınıf, aria ve yapı şablondan gelir
    const li = limitTemplate.content.querySelector(".limit-item").cloneNode(true);
    li.dataset.category = cat;

    if (spent >= limitVal) {
      li.classList.add("is-danger");
    } else if (ratio >= 0.8) {
      li.classList.add("is-warning");
    }

    const remainingText =
      diff >= 0
        ? `${formatCurrency(diff)} kaldı`
        : `${formatCurrency(Math.abs(diff))} aşıldı`;

    li.querySelector(".limit-name").textContent = catLabel;
    li.querySelector(".limit-usage").textContent = `${formatCurrency(spent)} / ${formatCurrency(limitVal)}`;

    const progressEl = li.querySelector(".progress");
    progressEl.setAttribute("aria-label", `${catLabel} limit kullanımı`);
    progressEl.setAttribute("aria-valuenow", String(clampedPercent));
    li.querySelector(".progress-bar").style.width = `${clampedPercent}%`;

    li.querySelector(".limit-percent").textContent = `%${percent}`;
    li.querySelector(".limit-remaining").textContent = remainingText;

    limitListEl.appendChild(li);

    // Uyarı kutusu oluştur (%80 veya %100)
    if (spent >= limitVal) {
      const alertDiv = alertsTemplate.content.querySelector(".alert-danger").cloneNode(true);
      alertDiv.id = `alert-${cat}`;
      alertDiv.textContent = "";
      const strongEl = document.createElement("strong");
      strongEl.textContent = "Limit aşıldı:";
      alertDiv.appendChild(strongEl);
      alertDiv.append(` ${catLabel} kategorisinde aylık limitin %100'ünü geçtiniz.`);
      alertContainerEl.appendChild(alertDiv);
    } else if (ratio >= 0.8) {
      const alertDiv = alertsTemplate.content.querySelector(".alert-warning").cloneNode(true);
      alertDiv.id = `alert-${cat}`;
      alertDiv.textContent = "";
      const strongEl = document.createElement("strong");
      strongEl.textContent = "Dikkat:";
      alertDiv.appendChild(strongEl);
      alertDiv.append(` ${catLabel} kategorisinde limitin %80'ine ulaştınız.`);
      alertContainerEl.appendChild(alertDiv);
    }
  });
}

function updateSortButtonsUI() {
  [sortDateBtn, sortAmountBtn].forEach((btn) => {
    const key = btn.dataset.sortKey;
    const th = btn.closest("th");
    btn.classList.remove("is-asc", "is-desc");
    if (th) th.setAttribute("aria-sort", "none");

    if (sortState.key === key && sortState.direction) {
      btn.classList.add(sortState.direction === "asc" ? "is-asc" : "is-desc");
      if (th) {
        th.setAttribute(
          "aria-sort",
          sortState.direction === "asc" ? "ascending" : "descending"
        );
      }
    }
  });
}

function renderAll() {
  const monthlyTx = getMonthlyTransactions();
  const { totalExpense } = renderSummary(monthlyTx);
  renderOverallBudget(totalExpense);
  const filteredTx = getFilteredAndSortedTransactions();
  renderTable(filteredTx, monthlyTx.length > 0);
  renderLimitsAndAlerts(monthlyTx);
  updateSortButtonsUI();
}

// =========================================================
// DÜZENLEME MODU
// =========================================================
function startEdit(txId) {
  const tx = transactions.find((item) => item.id === txId);
  if (!tx) return;

  editingId = tx.id;
  clearTransactionErrors();

  if (tx.type === "gelir") {
    txTypeIncome.checked = true;
  } else {
    txTypeExpense.checked = true;
  }

  txAmount.value = tx.amount;
  txDate.value = tx.date;
  updateCategoryOptions();
  txCategory.value = tx.category;
  txDescription.value = tx.description === "-" ? "" : tx.description;

  btnAddTransaction.textContent = "Değişiklikleri Kaydet";
  editModeLabel.textContent = `${CATEGORY_LABELS[tx.category] || tx.category} (${formatCurrency(tx.amount)})`;
  editModeBanner.hidden = false;
  transactionFormSection.classList.add("is-editing");

  renderAll();
  transactionFormSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function cancelEdit() {
  editingId = null;
  transactionForm.reset();
  txDate.value = getTodayISO();
  updateCategoryOptions();
  btnAddTransaction.textContent = "İşlem Ekle";
  editModeBanner.hidden = true;
  transactionFormSection.classList.remove("is-editing");
  clearTransactionErrors();
  renderAll();
}

// =========================================================
// OLAY DİNLEYİCİLERİ (EVENT LISTENERS)
// =========================================================
// 1. İşlem Ekleme / Güncelleme
transactionForm.addEventListener("submit", function (e) {
  e.preventDefault();
  clearTransactionErrors();

  const checkedType = document.querySelector('input[name="txType"]:checked');
  const type = checkedType ? checkedType.value : "gider";
  const amount = Number(txAmount.value);
  const date = txDate.value;
  const category = txCategory.value;
  const description = txDescription.value.trim();

  let hasError = false;
  if (!amount || amount <= 0) {
    setFieldError("tx-amount", "Geçerli bir tutar girin.");
    hasError = true;
  }
  if (!date) {
    setFieldError("tx-date", "Tarih seçin.");
    hasError = true;
  }
  if (!category) {
    setFieldError("tx-category", "Kategori seçin.");
    hasError = true;
  }

  if (hasError) {
    formErrorEl.textContent = "Lütfen hatalı veya eksik alanları düzeltin.";
    formErrorEl.hidden = false;
    return;
  }

  if (editingId) {
    const idx = transactions.findIndex((t) => t.id === editingId);
    if (idx !== -1) {
      transactions[idx] = {
        ...transactions[idx],
        type,
        amount,
        date,
        category,
        description: description || "-"
      };
    }
    saveToStorage();
    cancelEdit();
  } else {
    const newTx = {
      id: Date.now().toString(),
      type,
      amount,
      date,
      category,
      description: description || "-"
    };
    transactions.push(newTx);
    saveToStorage();
    transactionForm.reset();
    txDate.value = getTodayISO();
    updateCategoryOptions();
    renderAll();
  }
});

btnResetTransaction.addEventListener("click", function (e) {
  if (editingId) {
    e.preventDefault();
    cancelEdit();
  } else {
    clearTransactionErrors();
    setTimeout(() => {
      txDate.value = getTodayISO();
      updateCategoryOptions();
    }, 0);
  }
});

btnCancelEdit.addEventListener("click", cancelEdit);

// 2. Tablo içi Düzenle / Sil (Event Delegation)
transactionTbody.addEventListener("click", function (e) {
  const row = e.target.closest("tr");
  if (!row) return;
  const id = row.dataset.id;

  if (e.target.closest(".btn-delete")) {
    if (editingId === id) cancelEdit();
    transactions = transactions.filter((tx) => tx.id !== id);
    saveToStorage();
    renderAll();
  } else if (e.target.closest(".btn-edit")) {
    startEdit(id);
  }
});

// 3. Ay Değiştirme
function changeMonth(delta) {
  const [y, m] = (inputMonth.value || getCurrentMonthISO()).split("-").map(Number);
  const dateObj = new Date(y, m - 1 + delta, 1);
  const newY = dateObj.getFullYear();
  const newM = String(dateObj.getMonth() + 1).padStart(2, "0");
  inputMonth.value = `${newY}-${newM}`;
  renderAll();
}

btnPrevMonth.addEventListener("click", () => changeMonth(-1));
btnNextMonth.addEventListener("click", () => changeMonth(1));
inputMonth.addEventListener("change", renderAll);

// 4. Filtreleme ve Sıralama
if (filterForm) {
  filterForm.addEventListener("submit", function (e) {
    e.preventDefault();
    renderAll();
  });
}

[filterSearch, filterCategory, filterDateFrom, filterDateTo].forEach(
  (el) => {
    el.addEventListener("input", renderAll);
    el.addEventListener("change", renderAll);
  }
);

// Tür değişince kategori seçeneklerini senkronla, sonra yeniden çiz
filterType.addEventListener("change", function () {
  updateFilterCategoryOptions();
  renderAll();
});

btnClearFilters.addEventListener("click", function () {
  if (filterForm) filterForm.reset();
  setTimeout(() => {
    updateFilterCategoryOptions();
    renderAll();
  }, 0);
});

[sortDateBtn, sortAmountBtn].forEach((btn) => {
  btn.addEventListener("click", function () {
    const key = btn.dataset.sortKey;
    if (sortState.key === key) {
      sortState.direction = sortState.direction === "asc" ? "desc" : "asc";
    } else {
      sortState.key = key;
      sortState.direction = "desc";
    }
    renderAll();
  });
});

// 5. Kategori Limiti Kaydetme
limitForm.addEventListener("submit", function (e) {
  e.preventDefault();
  clearLimitErrors();

  const cat = limitCategory.value;
  const amount = Number(limitAmount.value);

  let hasError = false;
  if (!cat) {
    setFieldError("limit-category", "Kategori seçin.");
    hasError = true;
  }
  if (!amount || amount <= 0) {
    setFieldError("limit-amount", "Geçerli bir limit girin.");
    hasError = true;
  }

  if (hasError) return;

  limits[cat] = amount;
  saveToStorage();
  limitForm.reset();
  renderAll();
});

// 6. Demo Verisi Yükle & Veriyi Sıfırla
btnLoadDemo.addEventListener("click", function () {
  if (transactions.length > 0 || Object.keys(limits).length > 0) {
    if (!confirm("Mevcut işlemler ve kategori limitleri silinip demo verisi yüklenecek. Devam etmek istiyor musunuz?")) {
      return;
    }
  }
  const ym = inputMonth.value || getCurrentMonthISO();
  transactions = [
    { id: "101", type: "gelir", amount: 35000, date: `${ym}-01`, category: "maas", description: "Aylık maaş" },
    { id: "102", type: "gelir", amount: 4500, date: `${ym}-04`, category: "ek-gelir", description: "Freelance tasarım işi" },
    { id: "103", type: "gider", amount: 2600, date: `${ym}-05`, category: "market", description: "Haftalık market alışverişi" },
    { id: "104", type: "gider", amount: 1850, date: `${ym}-08`, category: "fatura", description: "Elektrik, su ve internet" },
    { id: "105", type: "gider", amount: 650, date: `${ym}-10`, category: "ulasim", description: "Aylık ulaşım kartı" },
    { id: "106", type: "gider", amount: 1250, date: `${ym}-12`, category: "eglence", description: "Konser ve yemek" }
  ];
  limits = {
    market: 3000,
    fatura: 2500,
    ulasim: 1000,
    eglence: 1000
  };
  saveToStorage();
  if (editingId) cancelEdit();
  else renderAll();
});

btnResetData.addEventListener("click", function () {
  if (!confirm("Tüm işlemler ve kategori limitleri silinecek. Emin misiniz?")) {
    return;
  }
  transactions = [];
  limits = {};
  localStorage.removeItem(STORAGE_TRANSACTIONS);
  localStorage.removeItem(STORAGE_LIMITS);
  if (editingId) cancelEdit();
  else renderAll();
});

// =========================================================
// BAŞLANGIÇ
// =========================================================
txTypeIncome.addEventListener("change", updateCategoryOptions);
txTypeExpense.addEventListener("change", updateCategoryOptions);

function init() {
  loadFromStorage();
  inputMonth.value = getCurrentMonthISO();
  txDate.value = getTodayISO();
  updateCategoryOptions();
  updateFilterCategoryOptions();
  renderAll();
}

init();