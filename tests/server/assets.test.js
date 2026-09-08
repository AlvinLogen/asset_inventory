const request = require("supertest");
const app = require("../../server/app");
const { closePool } = require("../../server/src/db");

const KNOWN_ASSET_ID = 1;
const RUN_ID = Date.now();

describe("GET /health", () => {
  test("returns 200 with status, uptime, and version", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.body).toHaveProperty("uptime");
    expect(res.body).toHaveProperty("version");
  });
});

describe("GET /api/v1/assets", () => {
  test("returns 200 with data array and meta object", async () => {
    const res = await request(app).get("/api/v1/assets");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty("total");
    expect(res.body.meta).toHaveProperty("page");
    expect(res.body.meta).toHaveProperty("limit");
  });

  test("meta.page defaults to 1 when not supplied", async () => {
    const res = await request(app).get("/api/v1/assets");
    expect(res.body.meta.page).toBe(1);
  });

  test("meta.limit defaults to 20 when not supplied", async () => {
    const res = await request(app).get("/api/v1/assets");
    expect(res.body.meta.limit).toBe(20);
  });

  test("respects the limit query param", async () => {
    const res = await request(app).get("/api/v1/assets?limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.meta.limit).toBe(2);
  });

  test("caps limit at 100", async () => {
    const res = await request(app).get("/api/v1/assets?limit=999");
    expect(res.body.meta.limit).toBe(100);
  });

  test("returns bounded pagination metadata", async () => {
    const response = await request(app)
      .get("/api/v1/assets?page=1&limit=2&sort=name&direction=asc")
      .expect(200);

    expect(response.body.data.length).toBeLessThanOrEqual(2);
    expect(response.body.meta).toEqual(
      expect.objectContaining({
        page: 1,
        limit: 2,
        total: expect.any(Number),
        totalPages: expect.any(Number),
        hasPrevious: false,
        hasNext: expect.any(Boolean),
      }),
    );

    const names = response.body.data.map((asset) => asset.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  test("combines literal search and status filters", async () => {
    const response = await request(app)
      .get("/api/v1/assets?search=%25&status=active&limit=10")
      .expect(200);

    expect(response.body.data).toEqual(expect.any(Array));
    expect(response.body.data.every((asset) => asset.status === "active")).toBe(
      true,
    );
  });

  test.each([
    ["sort=deleted_at", "sort"],
    ["direction=sideways", "direction"],
    ["page=0", "page"],
    ["limit=5000", "limit"],
    ["unknown=value", "query"],
  ])("rejects invalid query %s as RFC 7807", async (query, expectedField) => {
    const response = await request(app)
      .get(`/api/v1/assets?${query}`)
      .expect("Content-Type", /json/)
      .expect(400);

    expect(response.body).toEqual(
      expect.objectContaining({
        type: expect.stringContaining("validation-error"),
        title: "Validation Error",
        status: 400,
        detail: expect.stringContaining(expectedField),
        instance: expect.stringContaining("/api/v1/assets"),
      }),
    );
  });

  test("exposes the allowed client origin and request id", async () => {
    const response = await request(app)
      .get("/api/v1/assets?limit=1")
      .set("Origin", "http://127.0.0.1:5500")
      .expect(200);

    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://127.0.0.1:5500",
    );
    expect(response.headers["x-request-id"]).toBeTruthy();
  });
});

describe("GET /api/v1/assets/:id", () => {
  test("returns 200 with { data: asset} for a known id", async () => {
    const res = await request(app).get(`/api/v1/assets/${KNOWN_ASSET_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("id", KNOWN_ASSET_ID);
    expect(res.body.data).toHaveProperty("name");
    expect(res.body.data).toHaveProperty("type");
  });

  test("returns 404 RFC 7807 for an non-existent id", async () => {
    const res = await request(app).get("/api/v1/assets/9999999");
    expect(res.status).toBe(404);
    expect(res.body.type).toContain("not-found");
    expect(res.body).toHaveProperty("title");
    expect(res.body).toHaveProperty("status", 404);
    expect(res.body).toHaveProperty("detail");
    expect(res.body).toHaveProperty("instance");
  });

  test("returns 400 RFC 7807 for a non-integer id", async () => {
    const res = await request(app).get("/api/v1/assets/abc");
    expect(res.status).toBe(400);
    expect(res.body.type).toContain("validation-error");
    expect(res.body.status).toBe(400);
  });
});

describe("POST /api/v1/assets", () => {
  const createdIds = [];

  afterEach(async () => {
    for (const id of createdIds) {
      await request(app).delete(`/api/v1/assets/${id}`);
    }
    createdIds.length = 0;
  });

  test("returns 201 with created asset when body is valid", async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({
        name: "Test Laptop",
        type: "laptop",
        cost: 999.99,
        serial_number: `SN-TEST-${RUN_ID}`,
        purchase_date: "2024-01-15",
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.name).toBe("Test Laptop");
    expect(res.body.data.type).toBe("laptop");
    expect(res.body.data.status).toBe("available");

    createdIds.push(res.body.data.id);
  });

  test("returns 400 RFC 7807 when name is missing", async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({ type: "laptop" });

    expect(res.status).toBe(400);
    expect(res.body.type).toContain("validation-error");
    expect(res.body.detail).toMatch(/name/i);
  });

  test("returns 400 RFC 7807 when body is completely empty", async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });

  test("returns 400 when status is an invalid enum value", async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({
        name: "Test",
        type: "laptop",
        status: "broken",
      });

    expect(res.status).toBe(400);
    expect(res.body.detail).toMatch(/status/i);
  });

  test("returns 400 when cost is a negative number", async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({
        name: "Test",
        type: "laptop",
        cost: -50,
      });

    expect(res.status).toBe(400);
  });
});

describe("PUT /api/v1/assets/:id", () => {
  let testAssetId;

  beforeEach(async () => {
    const res = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({
        name: "PUT Test Asset",
        type: "monitor",
        serial_number: `SN-TEST-PUT-${Date.now()}`,
        purchase_date: "2024-01-15",
        cost: 100,
      });

    testAssetId = res.body.data.id;
  });

  afterEach(async () => {
    if (testAssetId) {
      await request(app).delete(`/api/v1/assets/${testAssetId}`);
    }
  });

  test("returns 200 with updated asset when body is valid", async () => {
    const res = await request(app)
      .put(`/api/v1/assets/${testAssetId}`)
      .set("Content-Type", "application/json")
      .send({
        name: "Updated Name",
      });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Updated Name");
    expect(res.body.data.type).toBe("monitor");
  });

  test("returns 404 for a non-existent id", async () => {
    const res = await request(app)
      .post(`/api/v1/assets/${testAssetId}`)
      .set("Content-Type", "application/json")
      .send({ name: "x" });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/v1/assets/:id", () => {
  test("returns 204 and soft-deletes the asset", async () => {
    const createRes = await request(app)
      .post("/api/v1/assets")
      .set("Content-Type", "application/json")
      .send({
        name: "Delete Me",
        type: "keyboard",
        serial_number: `SN-TEST-DEL-${RUN_ID}`,
        purchase_date: "2024-01-15",
        cost: 50,
      });

    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id;

    const deleteRes = await request(app).delete(`/api/v1/assets/${id}`);
    expect(deleteRes.status).toBe(204);
    expect(deleteRes.body).toEqual({});

    const getRes = await request(app).get(`/api/v1/assets/${id}`);
    expect(getRes.status).toBe(404);
  });

  test("returns 404 when deleting a non-existent id", async () => {
    const res = await request(app).delete("/api/v1/assets/999999");
    expect(res.status).toBe(404);
  });
});

describe("Uknown routes", () => {
  test("returns 404 RFC 7807 for an unregistered path", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("type");
    expect(res.body).toHaveProperty("title");
    expect(res.body).toHaveProperty("status", 404);
  });
});

afterAll(async () => {
  await closePool();
});
