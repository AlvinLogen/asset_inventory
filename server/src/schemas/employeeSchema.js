// Zod schemas for employee request bodies

const { z } = require("zod");

// Schema for POST /api/assets
const createEmployeeschema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  department: z.string().min(1, "Department is required").max(100),
  email: z.string().min(1, "Email is required").max(255),
});

// Schema for PUT /api/v1/employees/:id
const updateEmployeeSchema = createEmployeeschema.partial();

module.exports = { createEmployeeschema, updateEmployeeSchema };
