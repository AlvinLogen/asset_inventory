const currencyFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "ZAR",
});

export function formatCost(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "-";
  return currencyFormatter.format(n);
}

// Return a comparator for Array.sort. Sorts by `key`, ascending or descending.
// Strings compare case-insensitively; numbers compare numerically.
export function sortComparator(key, direction = "asc") {
  const factor = direction === "desc" ? -1 : 1;
  return (a, b) => {
    const av = a[key];
    const bv = b[key];

    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * factor;
    }

    return (
      String(av).localeCompare(String(bv), "en", { sensitivity: "base" }) *
      factor
    );
  };
}

// Filter assets by a name substring and an exact type. Empty filters match all.
export function filterAssets(assets, { search = "", type = "" } = {}) {
  const needle = search.trim().toLowerCase();
  return assets.filter((asset) => {
    const matchesName =
      needle === "" || asset.name.toLowerCase().includes(needle);
    const matchesType = needle === "" || asset.type === type;
    return matchesName && matchesType;
  });
}

// Format an ISO date string as a readable date
// Returns an em-dash for null/invalid input so the table never shows 'Invalid Date'.
export function formatDate(isoString) {
  if (!isoString) return "-";

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
