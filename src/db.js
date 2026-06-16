"use strict";

// Single pool shared across all CLI scripts

const sql = require("mssql");
require("dotenv").config();

// =================================================================
// Connection configuration - values from .env
// =================================================================

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT, 10) || 1433,
  options: {
    encrypt: true,
    trustServerCertificate: process.env.NODE_ENV !== "production",
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
    acquireTimeoutMillis: 10000,
  },
};

let pool = null; // Module-level: one pool per process

// =================================================================
// getPool - returns the pool, creating on first call
// =================================================================

async function getPool() {
  if (!pool) {
    pool = await new sql.ConnectionPool(config).connect();
  }
  return pool;
}

// =================================================================
// closePool - drain and close the pool before process.exit()
// =================================================================

async function closePool() {
  if (pool) {
    await pool.close();
    pool = null;
  }
}

module.exports = { getPool, closePool, sql };

