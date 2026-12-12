import { z } from 'zod';

export const uuidSchema = z.string().uuid();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
});

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Must be a valid 10-digit Indian mobile number');

export const paiseAmountSchema = z
  .number()
  .int('Amount must be in integer paise')
  .nonnegative('Amount cannot be negative');

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  tenantSlug: z.string().trim().min(2).max(64).optional(),
});

export const createTenantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  ownerEmail: z.string().trim().email(),
  ownerName: z.string().trim().min(2).max(100),
  ownerPhone: indianPhoneSchema,
});
