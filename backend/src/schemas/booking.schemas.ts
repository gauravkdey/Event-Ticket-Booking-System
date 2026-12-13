import { z } from 'zod';

/** Tickets must be a real JSON number: a whole number of at least 1. ("2" or 1.5 are rejected.) */
export const bookSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a whole number', required_error: 'Choose how many tickets' })
    .int('Tickets must be a whole number')
    .min(1, 'Book at least 1 ticket'),
});

export type BookInput = z.infer<typeof bookSchema>;
