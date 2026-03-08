// ===============================
// SUPABASE SETUP
// ===============================

const SUPABASE_URL = "https://iynmcgwswzvrsvipvmye.supabase.co";
const SUPABASE_KEY = "sb_publishable_0kK793EcdTip6YpH-xCYsA_6YF2R6LE";

const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_KEY);

let transactions = [];
let editId = null;
let pieChart, barChart;

const form = document.getElementById("transactionForm");
const list = document.getElementById("transactionList");
const toast = document.getElementById("toast");

// ===============================
// FETCH FROM SUPABASE
// ===============================

async function fetchTransactions() {
  const { data, error } = await supabaseClient
    .from("transactions")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    console.error("Fetch Error:", error);
    return;
  }

  transactions = data || [];
  render();
}

// ===============================
// ADD OR UPDATE
// ===============================

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const title = document.getElementById("title").value;
  const amount = Number(document.getElementById("amount").value);
  const type = document.getElementById("type").value;
  const category = document.getElementById("category").value;
  const date = document.getElementById("date").value;

  if (editId) {
    const { error } = await supabaseClient
      .from("transactions")
      .update({ title, amount, type, category, date })
      .eq("id", editId);

    if (error) console.error(error);

    showToast("Transaction Updated");
    editId = null;
  } else {
    const { error } = await supabaseClient
      .from("transactions")
      .insert([{ title, amount, type, category, date }]);

    if (error) console.error(error);

    showToast("Transaction Added");
  }

  form.reset();
  fetchTransactions();
});

// ===============================
// DELETE
// ===============================

async function deleteTransaction(id) {
  if (!confirm("Are you sure?")) return;

  const { error } = await supabaseClient
    .from("transactions")
    .delete()
    .eq("id", id);

  if (error) console.error(error);

  showToast("Transaction Deleted");
  fetchTransactions();
}

// ===============================
// EDIT
// ===============================

function editTransaction(id) {
  const t = transactions.find(t => t.id === id);
  if (!t) return;

  document.getElementById("title").value = t.title;
  document.getElementById("amount").value = t.amount;
  document.getElementById("type").value = t.type;
  document.getElementById("category").value = t.category;
  document.getElementById("date").value = t.date;

  editId = id;
}

// ===============================
// RENDER
// ===============================

function render() {
  list.innerHTML = "";

  const search = document.getElementById("search").value.toLowerCase();
  const categoryFilter = document.getElementById("categoryFilter").value;
  const monthFilter = document.getElementById("monthFilter").value;

  const filtered = transactions.filter(t =>
    t.title.toLowerCase().includes(search) &&
    (categoryFilter === "All" || t.category === categoryFilter) &&
    (!monthFilter || t.date.startsWith(monthFilter))
  );

  let income = 0;
  let expense = 0;
  let categoryTotals = {};

  filtered.forEach(t => {
    if (t.type === "income") income += Number(t.amount);
    else {
      expense += Number(t.amount);
      categoryTotals[t.category] =
        (categoryTotals[t.category] || 0) + Number(t.amount);
    }

    list.innerHTML += `
      <tr>
        <td>${t.title}</td>
        <td>${t.amount}</td>
        <td>${t.type}</td>
        <td>${t.category}</td>
        <td>${t.date}</td>
        <td>
          <button onclick="editTransaction(${t.id})">✏️</button>
          <button onclick="deleteTransaction(${t.id})">❌</button>
        </td>
      </tr>
    `;
  });

  document.getElementById("incomeTotal").innerText = income;
  document.getElementById("expenseTotal").innerText = expense;
  document.getElementById("balanceTotal").innerText = income - expense;

  updateCharts(income, expense, categoryTotals);
  updateExtraInfo(income, expense, categoryTotals);
}

// ===============================
// TOAST
// ===============================

function showToast(message) {
  toast.innerText = message;
  toast.style.display = "block";
  setTimeout(() => toast.style.display = "none", 2000);
}

// ===============================
// FILTER EVENTS
// ===============================

document.getElementById("search").addEventListener("input", render);
document.getElementById("categoryFilter").addEventListener("change", render);
document.getElementById("monthFilter").addEventListener("change", render);

document.getElementById("darkToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
});

// ===============================
// CHARTS
// ===============================

function updateCharts(income, expense, categoryTotals) {
  if (pieChart) pieChart.destroy();
  if (barChart) barChart.destroy();

  pieChart = new Chart(document.getElementById("pieChart"), {
    type: "pie",
    data: {
      labels: Object.keys(categoryTotals),
      datasets: [{
        data: Object.values(categoryTotals),
        backgroundColor: ["#ff6384","#36a2eb","#ffce56","#4bc0c0","#9966ff"]
      }]
    }
  });

  barChart = new Chart(document.getElementById("barChart"), {
    type: "bar",
    data: {
      labels: ["Income", "Expense"],
      datasets: [{
        data: [income, expense],
        backgroundColor: ["#4CAF50","#F44336"]
      }]
    }
  });
}

function updateExtraInfo(income, expense, categoryTotals) {
  const top = Object.entries(categoryTotals).sort((a,b)=>b[1]-a[1])[0];
  document.getElementById("topCategory").innerText =
    top ? `Top Spending: ${top[0]} (₹${top[1]})` : "";

  const percent = income ? ((income-expense)/income*100).toFixed(1) : 0;
  document.getElementById("savingsPercent").innerText =
    `Savings Rate: ${percent}%`;
}

// ===============================
// INITIAL LOAD
// ===============================

fetchTransactions();