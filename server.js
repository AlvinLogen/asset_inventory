// server.js - Node.js HTTP server

const http = require("http");
const { getPool, closePool } = require("./src/db");
const PORT = 3000;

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
