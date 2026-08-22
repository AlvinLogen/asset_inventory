// API route handler /api/v1/assignments

const express = require("express");

const { getPool } = require("../db");
const {
  ValidationError,
  NotFoundError,
  DatabaseError,
} = require("../errors/AppError");
const validate = require("../middleware/validate");
const { createAssignmentSchema } = require("../schemas/assignmentSchema");

const router = express.Router();

// -- GET /api/v1/assignments ----------------------------------------------------
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const pool = await getPool();
    const [dataResult, countResult] = await Promise.all([
      pool.request().input("limit", limit).input("offset", offset).query(`
        select asset_id, employee_id, assigned_date, returned_date, created_at, updated_at
        from dbo.assetassignments
        where deleted_at is null
        order by asset_id
        offset @offset rows fetch next @limit rows only
        `),
      pool.request().query(`
           select count(*) as total from dbo.assetassignments where deleted_at is null
          `),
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

// -- POST /api/v1/assignments ---------------------------------------------------
router.post("/", validate(createAssignmentSchema), async (req, res, next) => {
  try {
    const { asset_id, employee_id, assigned_date, returned_date } = req.body;
    const pool = await getPool();
    const assetIdCheck = await pool.request().input("asset_id", asset_id)
      .query(`
      select id from dbo.assets where id = @asset_id and deleted_at is null
      `);

    if (assetIdCheck.recordset.length === 0) {
      return next(new NotFoundError("Asset", asset_id));
    }

    const employeeIdCheck = await pool
      .request()
      .input("employee_id", employee_id).query(`
      select id from dbo.employees where id = @employee_id and deleted_at is null
      `);

    if (employeeIdCheck.recordset.length === 0) {
      return next(new NotFoundError("Employee", employee_id));
    }

    const result = await pool
      .request()
      .input("asset_id", asset_id)
      .input("employee_id", employee_id)
      .input("assigned_date", assigned_date ?? null)
      .input("returned_date", returned_date ?? null).query(`
      insert into dbo.assetassignments
        (asset_id, employee_id, assigned_date, returned_date, created_at, updated_at)
      output
        inserted.id, inserted.asset_id, inserted.employee_id, inserted.assigned_date, inserted.returned_date, inserted.created_at, inserted.updated_at
      values
        (@asset_id, @employee_id, @assigned_date, @returned_date, sysdatetimeoffset(), sysdatetimeoffset())

      `);

    res.status(201).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- DELETE /api/v1/assignments/:id----------------------------------------------
router.delete("/:id", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query(`
      update dbo.assetassignments
      set
        deleted_at = sysdatetimeoffset(), updated_at = sysdatetimeoffset()
      output
        inserted.id
      where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0) {
      return next(new NotFoundError("assetassignment", id));
    }

    res.status(204).send();
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

module.exports = router;
