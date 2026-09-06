const request = require("supertest");
const app = require("../../server/app");
const { closePool } = require("../../server/src/db");

const KNOWN_ASSET_ID = 5;
const KNOWN_EMPLOYEE_ID = 4;

describe("GET /api/v1/assignments", () => {
  test("returns 200 with data array and meta object", async () => {
    const res = await request(app).get("/api/v1/assignments");
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta).toHaveProperty("total");
    expect(res.body.meta).toHaveProperty("page");
    expect(res.body.meta).toHaveProperty("limit");
  });

  test("meta.page defaults to 1 when not supplied", async () => {
    const res = await request(app).get("/api/v1/assignments");
    expect(res.body.meta.page).toBe(1);
  });

  test("meta.limit defaults to 20 when not supplied", async () => {
    const res = await request(app).get("/api/v1/assignments");
    expect(res.body.meta.limit).toBe(20);
  });

  test("respects the limit query param", async () => {
    const res = await request(app).get("/api/v1/assignments?limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.meta.limit).toBe(2);
  });

  test("caps limit at 100", async () => {
    const res = await request(app).get("/api/v1/assignments?limit=999");
    expect(res.body.meta.limit).toBe(100);
  });
});

describe("POST /api/v1/assignments", () => {
  const currentDate = new Date();
  const dd = String(currentDate.getDate()).padStart(2, "0");
  const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
  const yyyy = currentDate.getFullYear();
  const formattedDate = `${yyyy}-${mm}-${dd}`;

  test("returns 201 with created asset when body is valid", async () => {
    const res = await request(app)
      .post("/api/v1/assignments")
      .set("Content-Type", "application/json")
      .send({
        asset_id: KNOWN_ASSET_ID,
        employee_id: KNOWN_EMPLOYEE_ID,
        assigned_date: formattedDate,
      });

    expect(res.status).toBe(201);
    expect(res.body.data).toHaveProperty("id");
    expect(res.body.data.asset_id).toBe(KNOWN_ASSET_ID);
    expect(res.body.data.employee_id).toBe(KNOWN_EMPLOYEE_ID);
    expect(res.body.data).toHaveProperty("assigned_date");
  });

  test("returns 400 RFC 7807 when asset id is missing", async () => {
    const res = await request(app)
      .post("/api/v1/assignments")
      .set("Content-Type", "application/json")
      .send({
        employee_id: `${KNOWN_EMPLOYEE_ID}`,
        assigned_date: formattedDate,
      });

    expect(res.status).toBe(400);
    expect(res.body.type).toContain("validation-error");
    expect(res.body.detail).toMatch(/asset_id/i);
  });

  test("returns 404 RFC 7807 when asset_id is referencing a non-existing id", async () => {
    const res = await request(app)
      .post("/api/v1/assignments")
      .set("Content-Type", "application/json")
      .send({
        asset_id: 999999,
        employee_id: KNOWN_EMPLOYEE_ID,
        assigned_date: formattedDate,
      });

    expect(res.status).toBe(404);
    expect(res.body.status).toBe(404);
  });
});

describe("DELETE /api/v1/assignments/:id", () => {
  const currentDate = new Date();
  const dd = String(currentDate.getDate()).padStart(2, "0");
  const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
  const yyyy = currentDate.getFullYear();
  const formattedDate = `${yyyy}-${mm}-${dd}`;

  test("returns 204 and soft-deletes the assignment", async () => {
    const createRes = await request(app)
      .post("/api/v1/assignments")
      .set("Content-Type", "application/json")
      .send({
        asset_id: KNOWN_ASSET_ID,
        employee_id: KNOWN_EMPLOYEE_ID,
        assigned_date: formattedDate,
      });

    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id;

    const deleteRes = await request(app).delete(`/api/v1/assignments/${id}`);
    expect(deleteRes.status).toBe(204);
    expect(deleteRes.body).toEqual({});

    const getRes = await request(app).get(`/api/v1/assignments/${id}`);
    expect(getRes.status).toBe(404);
    expect(getRes.body.type).toContain("not-found");
  });
});

afterAll(async () => {
  await closePool();
});
