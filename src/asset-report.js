"use strict";

// Usage:
//   npm run report                   → GROUP BY summary of all assets
//   npm run report -- Engineering    → assets assigned to Engineering department
//   npm run report -- Finance        → assets assigned to Finance department
// With argument: calls GetAssetsByDepartment stored procedure

const { getPool, closePool, sql } = require("./db");
const department = process.argv[2] || null;

async function assetReport() {
  const pool = await getPool();

  if (department) {
    const request = pool.request();
    request.input("dept", sql.NVarChar(100), department);

    const result = await request.execute("dbo.GetAssetsByDepartment");

    if (result.recordset.length === 0) {
      process.stderr.write(
        `No currently assigned assets for department: "${department}"\n`,
      );
      return;
    }

    process.stdout.write(
      `\nCurrently assigned assets - ${department} department \n`,
    );
    process.stdout.write("=".repeat(70) + "\n");
    console.table(result.recordset);
    process.stdout.write(`\nTotal: ${result.recordset.length} asset(s)\n`);
  } else {
    // Direct query: inventory summary grouped by type - this is an adhoc report query
    const result = await pool.request().query(`
        select
          type,
          count(id) as total,
          sum(case when status = 'available' then 1 else 0 end) as available,
          sum(case when status = 'assigned' then 1 else 0 end) as assigned,
          sum(case when status = 'retired' then 1 else 0 end) as retired,
          sum(cost) as total_cost,
          avg(cost) as avg_cost
        from dbo.assets
        group by type
        order by total_cost desc;
      `);

    // Intl.NumberFormat for locale-aware GBP currency display
    const formatter = new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: "GBP",
    });

    // .map() transforms the raw recordset into display-ready rows with formatted cost columns
    const formatted = result.recordset.map((row) => ({
      type: row.type,
      total: row.total,
      available: row.available,
      assigned: row.assigned,
      retired: row.retired,
      avg_cost: formatter.format(row.avg_cost),
      total_cost: formatter.format(row.total_cost),
    }));

    process.stdout.write("\nAsset Inventory - Summary Report\n");
    process.stdout.write("=".repeat(60) + "\n");
    console.table(formatted);

    // Grand Total
    const totals = await pool.request().query(`
      select
        count(id) as grand_total,
        sum(cost) as grand_total_cost
      from dbo.assets;
      `);

    const { grand_total, grand_total_cost } = total.recordset[0];
    process.stdout.write(
      `\nGrand total: ${grand_total} assets | Total value: ${formatter.format(grand_total_cost)}\n`,
    );
  }
}

assetReport()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    closePool().finally(() => process.exit(1));
  });
