import {
  formatCost,
  formatDate,
  sortComparator,
  filterAssets,
} from "../../public/js/helpers.js";

describe("formatCost", () => {
  test("formats a number as ZAR currency", () => {
    const result = formatCost(1499.99);
    expect(result).toMatch(/^R/);
    expect(result).toContain("1");
    expect(result).toContain("499");
  });

  test("formats a whole number with no stray decimals issues", () => {
    const result = formatCost(50);
    expect(result).toMatch(/^R/);
    expect(result).toContain("50");
  });

  test("returns an em-dash for non-numeric input (edge case)", () => {
    expect(formatCost("not a number")).toBe("-");
    expect(formatCost(NaN)).toBe("-");
  });
});

describe("formatDate", () => {
  test("formats an ISO date string as a readable UK date", () => {
    expect(formatDate("2024-03-01T00:00:00.000Z")).toBe("1 Mar 2024");
  });

  test("returns an em-dash for null or invalid input (edge case)", () => {
    expect(formatDate(null)).toBe("-");
    expect(formatDate("not a date")).toBe("-");
  });
});

describe("sortComparator", () => {
  const assets = [
    { name: "Monitor", cost: 200 },
    { name: "laptop", cost: 1500 },
    { name: "keyboard", cost: 80 },
  ];

  test("sort strings ascending, case-insensitively", () => {
    const sorted = [...assets].sort(sortComparator("name", "asc"));
    expect(sorted.map((a) => a.name)).toEqual([
      "keyboard",
      "laptop",
      "Monitor",
    ]);
  });

  test("sorts numbers descending", () => {
    const sorted = [...assets].sort(sortComparator("cost", "desc"));
    expect(sorted.map((a) => a.cost)).toEqual([1500, 200, 80]);
  });
});

describe("filterAssets", () => {
  const assets = [
    { name: "MacBook Pro", type: "laptop" },
    { name: "Dell Monitor", type: "monitor" },
    { name: "USB Keyboard", type: "keyboard" },
  ];

  test("filters by case-insensitive name substring", () => {
    const result = filterAssets(assets, { search: "book" });
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("MacBook Pro");
  });

  test("filters by exact type", () => {
    const result = filterAssets(assets, { type: "monitor" });
    expect(result.map((a) => a.name)).toEqual(["Dell Monitor"]);
  });

  test("returns all assets when filters are empty (edge case)", () => {
    expect(filterAssets(assets, {})).toHaveLength(3);
  });
});
