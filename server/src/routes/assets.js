// API route handler /api/v1/assets
const express = require("express");
const sql = require("mssql");
const { getPool } = require("../db");
const {
  ValidationError,
  NotFoundError,
  DatabaseError,
} = require("../errors/AppError");
const validate = require("../middleware/validate");
const validateQuery = require("../middleware/validateQuery");
const {
  createAssetSchema,
  updateAssetSchema,
  listAssetsQuerySchema,
} = require("../schemas/assetSchema");

const router = express.Router();

const SORT_COLUMNS = Object.freeze({
  name: "name",
  type: "type",
  cost: "cost",
  purchase_date: "purchase_date",
  status: "status",
});

function escapeLike(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function buildAssetFilter(query) {
  const clauses = ["deleted_at IS NULL"];

  if (query.search) {
    clauses.push(
      `(name LIKE @search ESCAPE '\\' OR serial_number LIKE @search ESCAPE '\\')`,
    );
  }
  if (query.type) clauses.push("type = @type");
  if (query.status) clauses.push("status = @status");

  return clauses.join(" AND ");
}

function bindAssetFilter(request, query) {
  if (query.search) {
    request.input("search", sql.NVarChar(202), `%${escapeLike(query.search)}%`);
  }

  if (query.type) request.input("type", sql.NVarChar(100), query.type);
  if (query.status) request.input("status", sql.NVarChar(30), query.status);

  return request;
}

function parseAssetId(rawId) {
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || String(id) !== rawId || id < 1) {
    throw new ValidationError("id must be a positive integer");
  }
  return id;
}

// -- GET /api/v1/assets ----------------------------------------------------
router.get(
  "/",
  validateQuery(listAssetsQuerySchema),
  async (req, res, next) => {
    const query = req.validateQuery;
    const offset = (query.page - 1) * query.limit;
    const whereSql = buildAssetFilter(query);
    const sortColumn = SORT_COLUMNS[query.sort];
    const sortDirection = query.direction === "desc" ? "DESC" : "ASC";

    try {
      const pool = await getPool();
      const countRequest = bindAssetFilter(pool.request(), query);
      const dataRequest = bindAssetFilter(pool.request(), query)
        .input("offset", sql.Int, offset)
        .input("limit", sql.Int, query.limit);

      const [dataResult, countResult] = await Promise.all([
        countRequest.query(`
          select count_big(*) as total
          from dbo.assets
          where ${whereSql}
          `),
        dataRequest.query(`
          select id, name, type, serial_number, purchase_date, cost, status, created_at, updated_at
          from dbo.assets
          where ${whereSql}
          order by ${sortColumn} ${sortDirection}, id asc
          offset @offset rows fetch next @limit rows only
          `),
      ]);

      const total = Number(countResult.recordset[0].total);
      const totalPages = Math.max(1, Math.ceil(total / query.limit));

      res.status(200).json({
        data: dataResult.recordset,
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasPrevious: query.page > 1,
          hasNext: query.page < totalPages,
        },
      });
    } catch (error) {
      return next(
        error instanceof ValidationError
          ? error
          : new DatabaseError(error.message),
      );
    }
  },
);

// -- GET /api/v1/assets/:id-------------------------------------------------
router.get("/:id", async (req, res, next) => {
  try {
    const id = parseAssetId(req.params.id);
    const pool = await getPool();
    const result = await pool.request().input("id", sql.Int, id).query(`
        select id, name, type, serial_number, purchase_date, cost, status, created_at, updated_at
        from dbo.Assets
        where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0) {
      return next(new NotFoundError("Asset", id));
    }
    return res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    return next(
      error instanceof ValidationError
        ? error
        : new DatabaseError(error.message),
    );
  }
});

// -- POST /api/v1/assets ------------------------------------------------------------
router.post("/", validate(createAssetSchema), async (req, res, next) => {
  try {
    const { name, type, serial_number, purchase_date, cost, status } = req.body;
    const pool = await getPool();
    const result = await pool
      .request()
      .input("name", sql.NVarChar(200), name)
      .input("type", sql.NVarChar(100), type)
      .input("serial_number", sql.NVarChar(100), serial_number ?? null)
      .input(
        "purchase_date",
        sql.DateTimeOffset,
        purchase_date ? new Date(purchase_date) : null,
      )
      .input("cost", sql.Decimal(12, 2), cost ?? null)
      .input("status", sql.NVarChar(30), status).query(`
      insert into dbo.assets
        (name, type, serial_number, purchase_date, cost, status, created_at, updated_at)
      output
        inserted.id, inserted.name, inserted.type, inserted.serial_number, inserted.purchase_date, inserted.cost, inserted.status, inserted.created_at, inserted.updated_at
      values
        (@name, @type, @serial_number, @purchase_date, @cost, @status, sysdatetimeoffset(), sysdatetimeoffset())
      `);

    return res.status(201).json({ data: result.recordset[0] });
  } catch (error) {
    return next(new DatabaseError(error.message));
  }
});

// -- PUT /api/v1/assets/:id ---------------------------------------------------------
router.put("/:id", validate(updateAssetSchema), async (req, res, next) => {
  try {
    const id = parseAssetId(req.params.id);
    const body = req.body;
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const pool = await getPool();
    const result = await pool
      .request()
      .input("id", sql.Int, id)
      .input("has_name", sql.Bit, has("name"))
      .input("name", sql.NVarChar(100), body.name ?? null)
      .input("has_type", sql.Bit, has("type"))
      .input("type", sql.NVarChar(50), body.type ?? null)
      .input("has_serial", sql.Bit, has("serial_number"))
      .input("serial_number", sql.NVarChar(100), body.serial_number ?? null)
      .input("has_date", sql.Bit, has("purchase_date"))
      .input(
        "purchase_date",
        sql.DateTimeOffset,
        body.purchase_date ? new Date(body.purchase_date) : null,
      )
      .input("has_cost", sql.Bit, has("cost"))
      .input("cost", sql.Decimal(12, 2), body.cost ?? null)
      .input("has_status", sql.Bit, has("status"))
      .input("status", sql.NVarChar(30), body.status ?? null).query(`
        update dbo.assets
        set
          name = case when @has_name = 1 then @name else name end,
          type = case when @has_type = 1 then @type else type end,
          serial_number = case when @has_serial = 1 then @serial_number else serial_number end,
          purchase_date = case when @has_date = 1 then @purchase_date else purchase_date end,
          cost = case when @has_cost = 1 then @cost else cost end,
          status = case when @has_status = 1 then @status else status end,
          updated_at = sysdatetimeoffset()
        output
          inserted.id, inserted.name, inserted.type, inserted.serial_number, inserted.purchase_date, inserted.cost, inserted.status, inserted.created_at, inserted.updated_at
        where id = @id and deleted_at is null
        `);

    if (result.recordset.length === 0)
      return next(new NotFoundError("Asset", id));
    return res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    return next(
      error instanceof ValidationError
        ? error
        : new DatabaseError(error.message),
    );
  }
});

// -- DELETE /api/v1/assets/:id -------------------------------------------------------
router.delete("/:id", async (req, res, next) => {
  try {
    const id = parseAssetId(req.params.id);
    const pool = await getPool();
    const result = await pool.request().input("id", sql.Int, id).query(`
      update dbo.assets
      set
        deleted_at = sysdatetimeoffset(), updated_at = sysdatetimeoffset()
      output
        inserted.id
      where id = @id and deleted_at is null
      `);

    if (result.recordset.length === 0)
      return next(new NotFoundError("asset", id));

    return res.status(204).send();
  } catch (error) {
    return next(
      error instanceof ValidationError
        ? error
        : new DatabaseError(error.message),
    );
  }
});

module.exports = router;
