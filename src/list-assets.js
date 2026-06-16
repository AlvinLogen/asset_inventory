"use strict";

// Usage:
//  npm run list -> lists all available assets (default)
//  npm run list --available -> same as above
//  npm run list --assigned  -> currently assigned assets
//  npm run list --retired   -> retired assets
// Calls: getAssetsByStatus stored procedure

const { getPool, closePool, sql } = require("./db");

// Read the status from the cli, default to 'available' - process.argv: [ 'node', 'src/list-assets.js', 'assigned' ]
const status = process.argv[2] || "available";
const validStatus = ["available", "assigned", "retired"];

if (!validStatus.includes(status)) {
  process.stderr.write(
    `Error: invalid status "${status}". Use: available, assigned, or retired.\n`,
  );
  process.exit(1);
}

async function listAssets() {
  const pool = await getPool();

  // Parameterized: @status is NEVER concatentated into the SQL string
  const request = pool.request();
  request.input("status", sql.NVarChar(50), status);

  const result = await request.execute("dbo.GetAssetsByStatus");

  if (result.recordset.length === 0) {
    process.stdout.write(`No assets with status "${status}".\n`);
    return;
  }

  process.stdout.write(`\nAssets with status: ${status.toUpperCase()}\n`);
  process.stdout.write("=".repeat(60) + "\n");
  console.table(result.recordset);
  process.stdout.write(`\nTotal: ${result.recordset.length} asset(s)\n`);
}

listAssets()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    closePool().finally(() => process.exit(1));
  });
