import { z } from 'zod';

export const EVENT_CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type EventCategory = (typeof EVENT_CATEGORIES)[number];

const eventCode = z
  .string()
  .trim()
  .min(2, 'Event code must be at least 2 characters')
  .max(20, 'Event code must be at most 20 characters')
  .regex(/^[A-Za-z0-9-]+$/, 'Use letters, numbers and hyphens only')
  .transform((code) => code.toUpperCase());

const fields = {
  eventCode,
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  venue: z.string().trim().min(1, 'Venue is required').max(120, 'Venue is too long'),
  category: z.enum(EVENT_CATEGORIES, { errorMap: () => ({ message: 'Choose a category' }) }),
  dateTime: z.coerce.date({ errorMap: () => ({ message: 'Enter a valid date and time' }) }),
  price: z
    .number({ invalid_type_error: 'Price must be a number', required_error: 'Price is required' })
    .int('Price must be a whole number')
    .min(0, 'Price cannot be negative'),
};

export const createEventSchema = z.object({
  ...fields,
  seatsAvailable: z
    .number({ invalid_type_error: 'Seats must be a number', required_error: 'Seats are required' })
    .int('Seats must be a whole number')
    .min(1, 'Offer at least 1 seat')
    .max(1_000_000, 'That is too many seats'),
});

/** Seats are deliberately absent here: they only change through bookings and add-seats. */
export const updateEventSchema = z
  .object(fields)
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: 'Send at least one field to update' });

export const addSeatsSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number', required_error: 'Seats are required' })
    .int('Seats must be a whole number')
    .min(1, 'Add at least 1 seat')
    .max(1_000_000, 'That is too many seats'),
});

// ---- search (query-string) -------------------------------------------------

const blankToUndefined = (value: unknown) => (value === '' ? undefined : value);
const text = z.preprocess(blankToUndefined, z.string().trim().max(100).optional());
const wholeNumber = z.preprocess(
  blankToUndefined,
  z.string().regex(/^\d+$/, 'Must be a whole number').transform(Number).optional(),
);

/** Accepts ISO timestamps or plain dates; a plain "to" date means the end of that day. */
const dateParam = (endOfDay: boolean) =>
  z.preprocess(
    blankToUndefined,
    z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date')
      .transform((v) => new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) && endOfDay ? `${v}T23:59:59.999Z` : v))
      .optional(),
  );

export const searchEventsSchema = z
  .object({
    q: text,
    name: text,
    venue: text,
    category: z.preprocess(
      (v) => (v === '' ? undefined : typeof v === 'string' ? v.toUpperCase() : v),
      z.enum(EVENT_CATEGORIES, { errorMap: () => ({ message: 'Unknown category' }) }).optional(),
    ),
    from: dateParam(false),
    to: dateParam(true),
    minPrice: wholeNumber,
    maxPrice: wholeNumber,
    includePast: z.preprocess(blankToUndefined, z.enum(['true', 'false']).optional()).transform((v) => v === 'true'),
  })
  .superRefine((q, ctx) => {
    if (q.minPrice !== undefined && q.maxPrice !== undefined && q.minPrice > q.maxPrice) {
      ctx.addIssue({ code: 'custom', path: ['maxPrice'], message: 'Max price must be at least the min price' });
    }
    if (q.from && q.to && q.from > q.to) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: 'End date must be after the start date' });
    }
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
