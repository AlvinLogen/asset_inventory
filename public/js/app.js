// app.js - fetch + render + interactivity
import {
  formatCost,
  formatDate,
  sortComparator,
  filterAssets,
} from "./helpers.js";

document.getElementById("footer-year").textContent = new Date().getFullYear();

// --- Observer: Scroll-reveal animation (mobile cards) ---------------
const revealObserver = new IntersectionObserver(
  (entries, oberserver) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        oberserver.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.1 },
);

// --- Module state ---------------------------------------------------
let allAssets = [];
let sortState = { key: "name", direction: "asc" };

// --- DOM references -------------------------------------------------
const tbody = document.getElementById("asset-tbody");
const statusEl = document.getElementById("status");
const resultCountEl = document.getElementById("result-count");
const searchInput = document.getElementById("search");
const typeFilter = document.getElementById("type-filter");

// --- Rendering ------------------------------------------------------
function renderRows(assets) {
  tbody.replaceChildren();

  if (assets.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 5;
    cell.textContent = "No assets match your filters.";
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  for (const asset of assets) {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = asset.name;
    nameCell.dataset.label = "Name";

    const typeCell = document.createElement("td");
    typeCell.textContent = asset.type;
    typeCell.dataset.label = "Type";

    const costCell = document.createElement("td");
    costCell.textContent = formatCost(asset.cost);
    costCell.dataset.label = "Cost";

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(asset.purchase_date);
    dateCell.dataset.label = "Purchased";

    const statusCell = document.createElement("td");
    statusCell.textContent = asset.status;
    statusCell.dataset.label = "Status";

    row.append(nameCell, typeCell, costCell, dateCell, statusCell);
    tbody.appendChild(row);
    revealObserver.observe(row); // fade this card in when it scrolls into view
  }
}

function updateResultCount(count) {
  resultCountEl.textContent = `${count} asset${count === 1 ? "" : "s"} shown`;
}

// --- Initial load ---------------------------------------------------
async function loadAssets() {
  statusEl.textContent = "Loading assets...";

  try {
    const response = await fetch("/api/assets");

    if (!response.ok) {
      throw new Error(`Server responded ${response.status}`);
    }

    allAssets = await response.json();
    statusEl.textContent = "";
    populateTypeFilter(allAssets);
    applyView();
  } catch (error) {
    console.error(error);
    statusEl.textContent = "Could not load assets. Is the server running?";
  }
}

function populateTypeFilter(assets) {
  const types = [...new Set(assets.map((a) => a.type))].sort();
  for (const type of types) {
    const option = document.createElement("option");
    option.value = type;
    option.textContent = type;
    typeFilter.appendChild(option);
  }
}

// applyView = filter, then sort, then render.
function applyView() {
  const filtered = filterAssets(allAssets, {
    search: searchInput.value,
    type: typeFilter.value,
  });

  const sorted = [...filtered].sort(
    sortComparator(sortState.key, sortState.direction),
  );
  renderRows(sorted);
  updateResultCount(sorted.length);
}

// --- Interaction wiring ---------------------------------------------
const sortButtons = document.querySelectorAll("th button[data-sort]");

for (const button of sortButtons) {
  button.addEventListener("click", () => {
    const key = button.dataset.sort;

    if (sortState.key === key) {
      sortState.direction = sortState.direction === "asc" ? "desc" : "asc";
    } else {
      sortState.key = key;
      sortState.direction = "asc";
    }

    updateSortIndicators();
    applyView();
  });
}

function updateSortIndicators() {
  for (const button of sortButtons) {
    if (button.dataset.sort === sortState.key) {
      button.dataset.direction = sortState.direction === "asc" ? "▲" : "▼";
      button.setAttribute(
        "aria-sort",
        sortState.direction === "asc" ? "ascending" : "descending",
      );
    } else {
      button.dataset.direction = "";
      button.removeAttribute("aria-sort");
    }
  }
}

// Search: debounce so we re-render after typing pauses, not on every keystroke.
let debounceTimer;
searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(applyView, 200);
});

typeFilter.addEventListener("change", applyView);

// --- Theme toggle ---------------------------------------------------
const themeToggle = document.getElementById("theme-toggle");

function syncTogglePressedState() {
  const isDark = document.documentElement.dataset.theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
}

syncTogglePressedState();

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.dataset.theme;
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("theme", next);
  syncTogglePressedState();
});

loadAssets();
