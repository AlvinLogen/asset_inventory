// server.js - Node.js HTTP server

const http = require("http");
const { getPool, closePool } = require("./src/db");
const PORT = 3000;

const fs = require("fs").promises;
const path = require("path");

const PUBLIC_DIR = path.join(__dirname, "public");
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

async function handleGetAssets(req, res) {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .query(
        `select id, name, type, serial_number, purchase_date, cost, status from dbo.assets order by name;`,
      );

    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(result.recordset));
  } catch (error) {
    console.error("GET /api/assets failed:", error);
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Internal server error" }));
  }
}

async function handleGetAssetById(req, res, id) {
  const assetId = Number.parseInt(id, 10);

  if (!Number.isInteger(assetId) || assetId < 1) {
    res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Invalid asset id." }));
    return;
  }

  try {
    const pool = await getPool();
    const result = await pool.request().input("id", assetId).query(`
      select id, name, type, serial_number, purchase_date, cost, status from dbo.assets where id = @id
      `);

    if (result.recordset.length === 0) {
      res.writeHead(404, { "Conent-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ error: "Asset not found." }));
      return;
    }

    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify(result.recordset[0]));
  } catch (error) {
    console.error("GET /api/assets/:id failed:", error);
    res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ error: "Internal server error." }));
  }
}

async function handleStatic(req, res, pathname) {
  // Default "/" to index.html
  const safeSuffix = pathname === "/" ? "/index.html" : pathname;

  // Resolve request path inside public/ and verify that it stays on the path
  const filePath = path.join(PUBLIC_DIR, safeSuffix);

  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  try {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Internal server error");
    } else {
      console.error("Static file error:", error);
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Internal server error");
    }
  }
}

function handleNotFound(req, res) {
  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: "URI Not found." }));
}

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;

  if (req.method === "GET" && path === "/api/assets") {
    return handleGetAssets(req, res);
  }

  const assetIdMatch = path.match(/^\/api\/assets\/(\d+)$/);

  if (req.method === "GET" && assetIdMatch) {
    return handleGetAssetById(req, res, assetIdMatch[1]);
  }

  if (req.method === "GET") {
    return handleStatic(req, res, path);
  }

  return handleNotFound(req, res);
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

// -- Graceful shutdown

process.on("SIGINT", async () => {
  console.log("\nShutting down: closing DB pool...");
  await closePool();
  process.exit(0);
});
