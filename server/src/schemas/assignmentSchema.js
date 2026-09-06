// Zod schemas for assignment request bodies

const { z, int } = require("zod");

// Schema for POST api/v1/assignments
const createAssignmentSchema = z.object({
  asset_id: z.number({ coerce: true }).int().min(1, "Asset id is required"),
  employee_id: z
    .number({ coerce: true })
    .int()
    .min(1, "Employee id is required"),
  assigned_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "assigned_date must be date (YYYY-MM-DD)")
    .optional(),
  returned_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "returned_date must be date (YYYY-MM-DD)")
    .optional(),
});

module.exports = { createAssignmentSchema };
