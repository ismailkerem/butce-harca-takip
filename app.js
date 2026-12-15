const STORAGE_TRANSACTIONS = "butce_islemler";
const STORAGE_LIMITS = "butce_limitler";

let transactions = [];
let limits = {};

function verileriYukle() {
    const kayitliIslemler = localStorage.getItem(STORAGE_TRANSACTIONS);
    const kayitliLimitler = localStorage.getItem(STORAGE_LIMITS);

    if (kayitliIslemler) {
        transactions = JSON.parse(kayitliIslemler);
    }

    if (kayitliLimitler) {
        limits = JSON.parse(kayitliLimitler);
    }
}

function verileriKaydet() {
    localStorage.setItem(STORAGE_TRANSACTIONS, JSON.stringify(transactions));
    localStorage.setItem(STORAGE_LIMITS, JSON.stringify(limits));
}

const inputMonth = document.getElementById("input-month");

function varsayilanAyiAyarla() {
    const bugun = new Date();
    const yil = bugun.getFullYear();
    const ay = String(bugun.getMonth() + 1).padStart(2, "0");
    inputMonth.value = yil + "-" + ay;
}

verileriYukle();
varsayilanAyiAyarla();