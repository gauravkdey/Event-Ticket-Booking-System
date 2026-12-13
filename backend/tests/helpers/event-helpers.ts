import { PrismaClient } from '@prisma/client';

let n = 0;
const DAY = 24 * 60 * 60 * 1000;

export const daysFromNow = (days: number): Date => new Date(Date.now() + days * DAY);

/** Inserts an event straight into the database (bypasses API rules, e.g. so we can create past events). */
export async function makeEvent(prisma: PrismaClient, overrides: Partial<{
  eventCode: string; name: string; venue: string; category: string; dateTime: Date; price: number; seatsAvailable: number; totalSeats: number;
}> = {}) {
  n += 1;
  const seats = overrides.seatsAvailable ?? 100;
  return prisma.event.create({
    data: {
      eventCode: `EV-${n}-${Math.floor(Math.random() * 1e6)}`,
      name: `Event ${n}`,
      venue: 'Test Hall',
      category: 'CONCERT',
      dateTime: daysFromNow(7),
      price: 500,
      totalSeats: overrides.totalSeats ?? seats,
      ...overrides,
      seatsAvailable: seats,
    },
  });
}

/** A valid body for POST /api/events. */
export const eventBody = (overrides: Record<string, unknown> = {}) => {
  n += 1;
  return {
    eventCode: `NEW-${n}-${Math.floor(Math.random() * 1e6)}`,
    name: 'Sufi Nights',
    venue: 'Rock Garden',
    category: 'CONCERT',
    dateTime: daysFromNow(14).toISOString(),
    price: 799,
    seatsAvailable: 120,
    ...overrides,
  };
};
