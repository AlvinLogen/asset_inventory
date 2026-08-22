// Zod schemas for asset request bodies

const { z } = require("zod");

// Schema for POST /api/v1/assets
const createAssetSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  type: z.string().min(1, "Type is required").max(100),
  serial_number: z.string().min(1, "Serial number is required").max(100),
  purchase_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "purchase_date must be a date (YYYY-MM-DD)")
    .optional()
    .nullable(),
  cost: z
    .number({ coerce: true })
    .nonnegative("Cost must be a positive number")
    .optional(),
  status: z
    .enum(["available", "assigned", "retired"])
    .optional()
    .default("available"),
});

// Schema for PUT /api/v1/assets:id
const updateAssetSchema = createAssetSchema.partial();

module.exports = { createAssetSchema, updateAssetSchema };
