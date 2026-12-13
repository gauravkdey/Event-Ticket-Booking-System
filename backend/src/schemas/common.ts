import { z } from 'zod';

/** Route ids arrive as strings; accept only positive whole numbers. */
export const idSchema = z
  .string()
  .regex(/^\d+$/, 'Id must be a positive whole number')
  .transform(Number)
  .refine((n) => n > 0 && Number.isSafeInteger(n), 'Id must be a positive whole number');

export const parseId = (value: unknown): number => idSchema.parse(value);
