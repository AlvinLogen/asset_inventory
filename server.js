// server.js - Node.js HTTP server

const http = require("http");
const PORT = 3000;

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Asset Inventory server is online.");
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
