// API route handler /api/v1/employees
const express = require("express");

const { getPool } = require("../db");
const {
  ValidationError,
  NotFoundError,
  DatabaseError,
} = require("../errors/AppError");
const validate = require("../middleware/validate");
const {
  createEmployeeschema,
  updateEmployeeSchema,
} = require("../schemas/employeeSchema");

const router = express.Router();

// -- GET /api/v1/employees ---------------------------------------------------------
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const pool = await getPool();

    const [dataResult, countResult] = await Promise.all([
      pool.request().input("limit", limit).input("offset", offset).query(`
        select id, name, department, email, created_at, updated_at
        from dbo.employees
        where deleted_at is null
        order by name
        offset @offset rows fetch next @limit rows only
        `),
      pool
        .request()
        .query(
          `select count(*) as total from dbo.employees where deleted_at is null`,
        ),
    ]);

    res.status(200).json({
      data: dataResult.recordset,
      meta: {
        total: countResult.recordset[0].total,
        page,
        limit,
      },
    });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- GET /api/v1/employees/:id -----------------------------------------------------
router.get("/:id", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query(`
      select id, name, department, email, created_at, updated_at
      from dbo.employees
      where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0) {
      return next(new NotFoundError("Employees", id));
    }

    res.status(200).json({
      data: result.recordset[0],
    });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- GET /api/v1/employees/:id/assets------------------------------------------------
router.get("/:id/assets", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const empResult = await pool.request().input("id", id).query(`
      select id
      from dbo.employees
      where id = @id and deleted_at is null
      `);

    if (empResult.recordset.length === 0) {
      return next(new NotFoundError("Employees", id));
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const [dataResult, countResult] = await Promise.all([
      pool
        .request()
        .input("limit", limit)
        .input("offset", offset)
        .input("id", id).query(`
        select a.id as asset_id, a.name as asset_name, a.type, a.serial_number, e.name as assigned_to, e.department, aa.assigned_date
        from dbo.assets a
        inner join dbo.assetassignments aa on aa.asset_id = a.id
        inner join dbo.employees e on e.id = aa.employee_id
        where aa.employee_id = @id
          and aa.returned_date is null and aa.deleted_at is null
        order by e.department, e.name, a.type
        offset @offset rows fetch next @limit rows only
        `),
      pool
        .request()
        .query(
          `select count(*) as total from dbo.assetassignments where returned_date is null and deleted_at is null`,
        ),
    ]);

    res.status(200).json({
      data: dataResult.recordset,
      meta: {
        total: countResult.recordset[0].total,
        page,
        limit,
      },
    });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- POST /api/v1/employees----------------------------------------------------------
router.post("/", validate(createEmployeeschema), async (req, res, next) => {
  try {
    const { name, department, email } = req.body;
    const pool = await getPool();

    const result = await pool
      .request()
      .input("name", name)
      .input("department", department)
      .input("email", email).query(`
      insert into dbo.employees
        (name, department, email, created_at, updated_at)
      output
        inserted.id, inserted.name, inserted.department, inserted.email, inserted.created_at, inserted.updated_at
      values
        (@name, @department, @email, sysdatetimeoffset(), sysdatetimeoffset())
      `);

    res.status(201).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});
// -- PUT /api/v1/employees/:id ------------------------------------------------------
router.put("/:id", validate(updateEmployeeSchema), async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();

    // Confirm the employee exists before update
    const check = await pool.request().input("id", id).query(`
      select id
      from dbo.employees
      where id = @id and deleted_at is null`);

    if (check.recordset.length === 0) {
      return next(new NotFoundError("employee", id));
    }

    // coalesce: use the new value if provided, keep existing column value if null
    const { name, department, email } = req.body;
    const result = await pool
      .request()
      .input("id", id)
      .input("name", name ?? null)
      .input("department", department ?? null)
      .input("email", email ?? null).query(`
        update dbo.employees
        set
          name = coalesce(@name, name),
          department = coalesce(@department, department),
          email = coalesce(@email, email),
          updated_at = sysdatetimeoffset()
        output
          inserted.id, inserted.name, inserted.department, inserted.email, inserted.created_at, inserted.updated_at
        where id = @id and deleted_at is null
        `);

    res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- DELETE /api/v1/employees/:id ---------------------------------------------------
router.delete("/:id", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query(`
      update dbo.employees
      set
        deleted_at = sysdatetimeoffset(), updated_at = sysdatetimeoffset()
      output
        inserted.id
      where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0) {
      return next(new NotFoundError("employee", id));
    }

    res.status(204).send();
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

module.exports = router;
