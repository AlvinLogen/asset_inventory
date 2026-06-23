"use-strict";

// Usage:
//   node src/search-assets.js --type laptop
//   node src/search-assets.js --max-cost 1500
//   node src/search-assets.js --type laptop --max-cost 1500
//   node src/search-assets.js                              (returns all assets)

const { getPool, closePool, sql } = require("./db");

function getArg(argName) {
  const idx = process.argv.indexOf(argName);
  return idx !== -1 ? process.argv[idx + 1] : null;
}

const typeFilter = getArg("--type");
const maxCostFilter = getArg("--max-cost");

if (typeFilter !== null && !/^[a-z]+$/i.test(typeFilter)) {
  process.stderr.write(
    `Error: --type must contain only letters (e.g. laptop, server). Got: "${typeFilter}"\n`,
  );
  process.exit(1);
}

if (maxCostFilter !== null) {
  const parsed = parseFloat(maxCostFilter);
  if (isNaN(parsed) || parsed < 0) {
    process.stderr.write(
      `Error: --max-cost must be a positive number. Got "${maxCostFilter}"\n`,
    );
    process.exit(1);
  }
}

async function searchAssets() {
  const pool = await getPool();
  const request = pool.request();

  const conditions = [];

  if (typeFilter) {
    conditions.push("type = @type");
    request.input("type", sql.NVarChar(100), typeFilter);
  }

  if (maxCostFilter !== null) {
    conditions.push("cost <= @maxCost");
    request.input("maxCost", sql.Decimal(10, 2), parseFloat(maxCostFilter));
  }

  const whereClause =
    conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const result = await request.query(`
    select id, name, type, serial_number, cost, status, purchase_date
    from dbo.assets
    ${whereClause}
    order by cost asc;
    `);

  const filters = [];
  if (typeFilter) filters.push(`type = "${typeFilter}"`);
  if (maxCostFilter)
    filters.push(`cost <= ${parseFloat(maxCostFilter).toFixed(2)}`);

  const filterDesc =
    filters.length > 0 ? filters.join(", ") : "no filters (all assets)";

  process.stdout.write(`\nSearch results - ${filterDesc}\n`);
  process.stdout.write("=".repeat(60) + "\n");

  if (result.recordset.length === 0) {
    process.stdout.write("No assets match the search criteria.\n");
    return;
  }

  console.table(result.recordset);
  process.stdout.write(`\nFound: ${result.recordset.length} asset(s)\n`);
}

searchAssets()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    closePool().finally(() => process.exit(1));
  });
