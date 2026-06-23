"use-strict";

// Usage: npm run assign -- <asset_id> <employee_id>
// Example: npm run assign -- 4 2   (assign asset 4 to employee 2)
//
// Inserts a new row in AssetAssignments and updates the asset status to 'assigned'.

const { getPool, closePool, sql } = require("./db");
const assetId = parseInt(process.argv[2], 10);
const employeeId = parseInt(process.argv[3], 10);

if (isNaN(assetId) || isNaN(employeeId)) {
  process.stderr.write("Usage: npm run assign -- <asset_id> <employee_id>\n");
  process.stderr.write("Example: npm run assign -- 4 2\n");
  process.exit(1);
}

async function assignAsset() {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    
    // 1: check the asset exists and is available
    const check = new sql.Request(transaction);
    check.input("asset_id", sql.Int, assetId);

    const assetResult = await check.query(`
      select id, name, type, status
      from dbo.assets
      where id = @asset_id;
      `);

    if (assetResult.recordset.length === 0) {
      throw new Error(`Asset with id ${assetId} not found.`);
    }

    const asset = assetResult.recordset[0];
    if (asset.status !== "available") {
      throw new Error(
        `Asset "${asset.name}" is not available (current status: ${asset.status})`,
      );
    }

    // 2: Check the employee exists
    const empCheck = new sql.Request(transaction);
    empCheck.input("employee_id", sql.Int, employeeId);
    const empResult = await empCheck.query(`
        select id, name, department
        from dbo.employees
        where id = @employee_id;
      `);

    if (empResult.recordset.length === 0) {
      throw new Error(`Employee with id ${employeeId} not found.`);
    }

    const employee = empResult.recordset[0];

    // 3: Insert the assignment record
    const insertReq = new sql.Request(transaction);
    insertReq.input("asset_id", sql.Int, assetId);
    insertReq.input("employee_id", sql.Int, employeeId);
    insertReq.input("assigned_date", sql.Date, new Date());

    await insertReq.query(`
      insert into dbo.assetassignments (asset_id, employee_id, assigned_date)
      values(@asset_id, @employee_id, @assigned_date);
      `);

    // 4: Update the asset status to 'assigned'
    const updateReq = new sql.Request(transaction);
    updateReq.input("asset_id", sql.Int, assetId);

    await updateReq.query(`
      update dbo.assets
      set status = 'assigned',
          updated_at = GETUTCDATE()
      where id = @asset_id;
      `);

    await transaction.commit();

    process.stdout.write("\nAssignment successful\n");
    process.stdout.write(`Asset: [${assetId}] ${asset.name} (${asset.type})\n`);
    process.stdout.write(
      `Employee: [${employeeId}] ${employee.name} (${employee.department})\n`,
    );
    process.stdout.write(`Date: ${new Date().toISOString().split("T")[0]}\n`);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

assignAsset()
  .then(() => closePool())
  .then(() => process.exit(0))
  .catch((err) => {
    process.stderr.write(`Error: ${err.message}\n`);
    closePool().finally(() => process.exit(1));
  });
