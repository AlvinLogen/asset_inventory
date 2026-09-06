// API route handler /api/v1/assets
const express = require("express");

const { getPool } = require("../db");
const {
  ValidationError,
  NotFoundError,
  DatabaseError,
} = require("../errors/AppError");
const validate = require("../middleware/validate");
const {
  createAssetSchema,
  updateAssetSchema,
} = require("../schemas/assetSchema");

const router = express.Router();

// -- GET /api/v1/assets ----------------------------------------------------
router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = (page - 1) * limit;

    const pool = await getPool();

    const [dataResult, countResult] = await Promise.all([
      pool.request().input("limit", limit).input("offset", offset).query(`
        select id, name, type, serial_number, purchase_date, cost, status, created_at, updated_at
        from dbo.Assets
        where deleted_at IS NULL
        order by name
        offset @offset rows fetch next @limit rows only
        `),
      pool
        .request()
        .query(
          `select count(*) as total from dbo.assets where deleted_at is null`,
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

// -- GET /api/v1/assets/:id-------------------------------------------------
router.get("/:id", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query(`
        select id, name, type, serial_number, purchase_date, cost, status, created_at, updated_at
        from dbo.Assets
        where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0) {
      return next(new NotFoundError("Asset", id));
    }

    res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- POST /api/v1/assets ------------------------------------------------------------
router.post("/", validate(createAssetSchema), async (req, res, next) => {
  try {
    const { name, type, serial_number, purchase_date, cost, status } = req.body;
    const pool = await getPool();

    const result = await pool
      .request()
      .input("name", name)
      .input("type", type)
      .input("serial_number", serial_number ?? null)
      .input("purchase_date", purchase_date ?? null)
      .input("cost", cost ?? null)
      .input("status", status).query(`
      insert into dbo.assets
        (name, type, serial_number, purchase_date, cost, status, created_at, updated_at)
      output
        inserted.id, inserted.name, inserted.type, inserted.serial_number, inserted.purchase_date, inserted.cost, inserted.status, inserted.created_at, inserted.updated_at
      values
        (@name, @type, @serial_number, @purchase_date, @cost, @status, sysdatetimeoffset(), sysdatetimeoffset())
      `);

    res.status(201).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- PUT /api/v1/assets/:id ---------------------------------------------------------
router.put("/:id", validate(updateAssetSchema), async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();

    // Confirm the asset exists before update
    const check = await pool
      .request()
      .input("id", id)
      .query(`select id from dbo.assets where id = @id and deleted_at is null`);
    if (check.recordset.length === 0)
      return next(new NotFoundError("asset", id));

    // coalesce: use the new value if provided; keep exist column value if null
    const { name, type, serial_number, purchase_date, cost, status } = req.body;
    const result = await pool
      .request()
      .input("id", id)
      .input("name", name ?? null)
      .input("type", type ?? null)
      .input("serial_number", serial_number ?? null)
      .input("purchase_date", purchase_date ?? null)
      .input("cost", cost ?? null)
      .input("status", status ?? null).query(`
        update dbo.assets
        set
          name = coalesce(@name, name),
          type = coalesce(@type, type),
          serial_number = coalesce(@serial_number, serial_number),
          purchase_date = coalesce(@purchase_date, purchase_date),
          cost = coalesce(@cost, cost),
          status = coalesce(@status, status),
          updated_at = sysdatetimeoffset()
        output
          inserted.id, inserted.name, inserted.type, inserted.serial_number, inserted.purchase_date, inserted.cost, inserted.status, inserted.created_at, inserted.updated_at
        where id = @id and deleted_at is null
        `);

    res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

// -- DELETE /api/v1/assets/:id -------------------------------------------------------
router.delete("/:id", async (req, res, next) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id < 1) {
    return next(new ValidationError("id must be a positive integer"));
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", id).query(`
      update dbo.assets
      set
        deleted_at = sysdatetimeoffset(), updated_at = sysdatetimeoffset()
      output
        inserted.id
      where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0)
      return next(new NotFoundError("asset", id));

    res.status(204).send();
  } catch (error) {
    next(new DatabaseError(error.message));
  }
});

module.exports = router;
