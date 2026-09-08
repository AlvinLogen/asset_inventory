// Zod schemas for asset request bodies

const { z } = require("zod");
const statusSchema = z.enum(["available", "assigned", "retired"]);

// Schema for POST /api/v1/assets
const createAssetSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(200),
    type: z.string().min(1, "Type is required").max(100),
    serial_number: z.string().min(1, "Serial number is required").max(100),
    purchase_date: z
      .string()
      .datetime({
        offset: true,
        message: "purchase_date must be ISO 8601 with an offset",
      })
      .optional()
      .nullable(),
    cost: z.coerce
      .number()
      .positive("Cost must be greater than zero")
      .optional()
      .nullable(),
    status: statusSchema.optional().default("active"),
  })
  .strict();

// Schema for PUT /api/v1/assets:id
const updateAssetSchema = createAssetSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one asset field is required",
  });

const listAssetsQuerySchema = z
  .object({
    search: z.string().trim().max(200).optional().default(""),
    type: z.string().trim().max(100).optional().default(""),
    status: z
      .union([z.literal(""), statusSchema])
      .optional()
      .default(),
    sort: z
      .enum(["name", "type", "cost", "purchase_date", "status"])
      .optional()
      .default("name"),
    direction: z.enum(["asc", "desc"]).optional().default("asc"),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  })
  .strict();

module.exports = {
  createAssetSchema,
  updateAssetSchema,
  listAssetsQuerySchema,
};
