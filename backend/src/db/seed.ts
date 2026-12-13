import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

/** Documented demo logins. Only created by the seed, never by the public register endpoint. */
export const DEMO_ADMIN = { email: 'admin@stub.test', password: 'Admin@1234' };
export const DEMO_USER = { email: 'demo@stub.test', password: 'Demo@1234' };

const DAY = 24 * 60 * 60 * 1000;
/** A date `days` from now at a given Indian Standard Time (UTC+5:30) wall-clock time. */
function atIst(days: number, hour: number, minute = 0, now = new Date()): Date {
  const d = new Date(now.getTime() + days * DAY);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hour - 5, minute - 30));
}

/** Fills an empty database with demo accounts, events and bookings. Returns false if data already exists. */
export async function seedIfEmpty(prisma: PrismaClient, options: { bcryptRounds: number; now?: Date }): Promise<boolean> {
  if ((await prisma.user.count()) > 0 || (await prisma.event.count()) > 0) return false;
  const now = options.now ?? new Date();

  const admin = await prisma.user.create({
    data: { name: 'Gagan (Admin)', email: DEMO_ADMIN.email, passwordHash: await bcrypt.hash(DEMO_ADMIN.password, options.bcryptRounds), role: 'ADMIN' },
  });
  void admin;
  const demo = await prisma.user.create({
    data: { name: 'Demo Guest', email: DEMO_USER.email, passwordHash: await bcrypt.hash(DEMO_USER.password, options.bcryptRounds), role: 'USER' },
  });

  const events = [
    { eventCode: 'MRL-01', name: 'Midnight Raga Live', venue: 'Sunset Arena, Chandigarh', category: 'CONCERT', dateTime: atIst(9, 19, 30, now), price: 1499, seatsAvailable: 46, totalSeats: 300 },
    { eventCode: 'DSC-01', name: 'DevSummit Chandigarh', venue: 'Convention Centre, Sector 17', category: 'CONFERENCE', dateTime: atIst(32, 9, 0, now), price: 899, seatsAvailable: 186, totalSeats: 300 },
    { eventCode: 'PPC-01', name: 'Punjab Premier Cup Final', venue: 'Sector 16 Stadium', category: 'SPORTS', dateTime: atIst(24, 18, 0, now), price: 499, seatsAvailable: 0, totalSeats: 500 },
    { eventCode: 'LTL-01', name: 'The Last Train to Lahore', venue: 'Tagore Theatre, Sector 18', category: 'THEATRE', dateTime: atIst(37, 19, 0, now), price: 650, seatsAvailable: 120, totalSeats: 150 },
    { eventCode: 'SFN-01', name: 'Sufi Nights', venue: 'Rock Garden, Chandigarh', category: 'CONCERT', dateTime: atIst(16, 20, 0, now), price: 1999, seatsAvailable: 210, totalSeats: 400 },
    { eventCode: 'CHM-01', name: 'Chandigarh Half Marathon', venue: 'Sukhna Lake', category: 'SPORTS', dateTime: atIst(45, 6, 0, now), price: 799, seatsAvailable: 640, totalSeats: 1000 },
  ];
  const created: Record<string, number> = {};
  for (const event of events) {
    created[event.eventCode] = (await prisma.event.create({ data: event })).id;
  }

  await prisma.booking.createMany({
    data: [
      { userId: demo.id, eventId: created['MRL-01'], tickets: 2, totalPrice: 2998, status: 'CONFIRMED', bookedAt: new Date(now.getTime() - 2 * DAY) },
      { userId: demo.id, eventId: created['LTL-01'], tickets: 4, totalPrice: 2600, status: 'CONFIRMED', bookedAt: new Date(now.getTime() - 2 * DAY + 1000) },
      { userId: demo.id, eventId: created['DSC-01'], tickets: 1, totalPrice: 899, status: 'CANCELLED', bookedAt: new Date(now.getTime() - 3 * DAY), cancelledAt: new Date(now.getTime() - 2.5 * DAY) },
    ],
  });
  return true;
}
