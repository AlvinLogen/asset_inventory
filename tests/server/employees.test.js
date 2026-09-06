const request = require("supertest");
const app = require("../../server/app");
const { closePool } = require("../../server/src/db");

const KNOWN_EMPLOYEE_ID = 3;
const RUN_ID = Date.now();

describe("GET /api/v1/employees", () => {
  test("returns 200 with data array and meta object", async () => {
    const res = await request(app).get("/api/v1/employees");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty("total");
    expect(res.body.meta).toHaveProperty("page");
    expect(res.body.meta).toHaveProperty("limit");
  });

  test("meta.page defaults to 1 when not supplied", async () => {
    const res = await request(app).get("/api/v1/employees");
    expect(res.body.meta.page).toBe(1);
  });

  test("meta.limit defaults to 20 when not supplied", async () => {
    const res = await request(app).get("/api/v1/employees");
    expect(res.body.meta.limit).toBe(20);
  });

  test("respects the limit query param", async () => {
    const res = await request(app).get("/api/v1/employees?limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.meta.limit).toBe(2);
  });

  test("caps limit at 100", async () => {
    const res = await request(app).get("/api/v1/employees?limit=999");
    expect(res.body.meta.limit).toBe(100);
  });
});

describe("GET /api/v1/employees/:id", () => {
  test("returns 200 with {data: employee} for a known id", async () => {
    const res = await request(app).get(
      `/api/v1/employees/${KNOWN_EMPLOYEE_ID}`,
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty("id", KNOWN_EMPLOYEE_ID);
    expect(res.body.data).toHaveProperty("name");
    expect(res.body.data).toHaveProperty("department");
  });

  test("returns 404 RFC 7807 for a non-existent id", async () => {
    const res = await request(app).get("/api/v1/employees/999");
    expect(res.status).toBe(404);
    expect(res.body.type).toContain("not-found");
    expect(res.body).toHaveProperty("title");
    expect(res.body).toHaveProperty("status", 404);
    expect(res.body).toHaveProperty("detail");
    expect(res.body).toHaveProperty("instance");
  });

  test("returns 400 RFC 7807 for a non-integer id", async () => {
    const res = await request(app).get("/api/v1/employees/abc");
    expect(res.status).toBe(400);
    expect(res.body.type).toContain("validation-error");
    expect(res.body.status).toBe(400);
  });
});

describe("GET /api/v1/employees/:id/assets", () => {
  test("returns 200 with data array for a valid employee id", async () => {
    const res = await request(app).get(
      `/api/v1/employees/${KNOWN_EMPLOYEE_ID}/assets`,
    );
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty("total");
  });

  test("returns 404 for a non-existent employee", async () => {
    const res = await request(app).get("/api/v1/employees/99999/assets");
    expect(res.status).toBe(404);
  });
});

describe("POST /api/v1/employees", () => {
  const createIds = [];

  afterEach(async () => {
    for (const id of createIds) {
      await request(app).delete(`/api/v1/employees/${id}`);
    }

    createIds.length = 0;
  });

  test("returns 201 with created asset when body is valid", async () => {
    const res = await request(app)
      .post("/api/v1/employees")
      .set("Content-Type", "application/json")
      .send({
        name: "Alvin James",
        department: "Engineering",
        email: `test-${RUN_ID}@email.com`,
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.name).toBe("Alvin James");
    expect(res.body.data.department).toBe("Engineering");
    expect(res.body.data.email).toBe(`test-${RUN_ID}@email.com`);

    createIds.push(res.body.data.id);
  });

  test("returns 400 RFC 7807 when name is missing", async () => {
    const res = await request(app)
      .post("/api/v1/employees")
      .set("Content-Type", "application/json")
      .send({
        department: "Warehouse",
      });

    expect(res.status).toBe(400);
    expect(res.body.type).toContain("validation-error");
    expect(res.body.detail).toMatch(/name/i);
  });

  test("returns 400 RFC 7807 when body is completely empty", async () => {
    const res = await request(app)
      .post("/api/v1/employees")
      .set("Content-Type", "application/json")
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.status).toBe(400);
  });
});

describe("PUT /api/v1/employees/:id", () => {
  let testEmployeeId;

  beforeEach(async () => {
    const res = await request(app)
      .post("/api/v1/employees")
      .set("Content-Type", "application/json")
      .send({
        name: "PUT Test Employee",
        department: "Finance",
        email: `testing-${Date.now()}@test.com`,
      });

    testEmployeeId = res.body.data.id;
  });

  afterEach(async () => {
    if (testEmployeeId) {
      await request(app).delete(`/api/v1/employees/${testEmployeeId}`);
    }
  });

  test("returns 200 with updated employee when body is valid", async () => {
    const res = await request(app)
      .put(`/api/v1/employees/${testEmployeeId}`)
      .set("Content-Type", "application/json")
      .send({
        name: "Updated Name",
      });

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Updated Name");
    expect(res.body.data.department).toBe("Finance");
  });

  test("returns 404 for a non-existent id", async () => {
    const res = await request(app)
      .post(`/api/v1/employees/${testEmployeeId}`)
      .set("Content-Type", "application/json")
      .send({ name: "x" });
    expect(res.status).toBe(404);
  });
});

describe("DELETE /api/v1/employees/:id", () => {
  test("returns 204 and soft-deletes the asset", async () => {
    const createRes = await request(app)
      .post("/api/v1/employees")
      .set("Content-Type", "application/json")
      .send({
        name: "Delete Me",
        department: "Finance",
        email: `delete-${RUN_ID}@test.com`,
      });

    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id;

    const deleteRes = await request(app).delete(`/api/v1/employees/${id}`);
    expect(deleteRes.status).toBe(204);
    expect(deleteRes.body).toEqual({});

    const getRes = await request(app).get(`/api/v1/employees/${id}`);
    expect(getRes.status).toBe(404);
  });

  test("returns 404 when deleting a non-existent id", async () => {
    const res = await request(app).delete("/api/v1/employees/999999");
    expect(res.status).toBe(404);
  });
});

afterAll(async () => {
  await closePool();
});
