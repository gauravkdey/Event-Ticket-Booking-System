import { PrismaClient } from '@prisma/client';
import { isPostgresUrl } from '../config/prisma';

/**
 * Plain SQL that mirrors prisma/schema.template.prisma. Running it is idempotent, so the API can
 * create its own tables on start-up (no Prisma schema-engine binary needed, which keeps
 * installs and CI light). Keep this file in sync with the Prisma model.
 */
const sqlite = [
  `CREATE TABLE IF NOT EXISTS "User" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'USER', "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`,
  `CREATE TABLE IF NOT EXISTS "Event" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "eventCode" TEXT NOT NULL, "name" TEXT NOT NULL, "venue" TEXT NOT NULL, "category" TEXT NOT NULL, "dateTime" DATETIME NOT NULL, "price" INTEGER NOT NULL, "seatsAvailable" INTEGER NOT NULL, "totalSeats" INTEGER NOT NULL, "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" DATETIME NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Event_eventCode_key" ON "Event"("eventCode")`,
  `CREATE INDEX IF NOT EXISTS "Event_dateTime_idx" ON "Event"("dateTime")`,
  `CREATE TABLE IF NOT EXISTS "Booking" ("id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT, "userId" INTEGER NOT NULL, "eventId" INTEGER NOT NULL, "tickets" INTEGER NOT NULL, "totalPrice" INTEGER NOT NULL, "bookedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "status" TEXT NOT NULL DEFAULT 'CONFIRMED', "cancelledAt" DATETIME, FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE, FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE RESTRICT ON UPDATE CASCADE)`,
  `CREATE INDEX IF NOT EXISTS "Booking_userId_idx" ON "Booking"("userId")`,
  `CREATE INDEX IF NOT EXISTS "Booking_eventId_idx" ON "Booking"("eventId")`,
];

const postgres = [
  `CREATE TABLE IF NOT EXISTS "User" ("id" SERIAL NOT NULL, "name" TEXT NOT NULL, "email" TEXT NOT NULL, "passwordHash" TEXT NOT NULL, "role" TEXT NOT NULL DEFAULT 'USER', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "User_pkey" PRIMARY KEY ("id"))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email")`,
  `CREATE TABLE IF NOT EXISTS "Event" ("id" SERIAL NOT NULL, "eventCode" TEXT NOT NULL, "name" TEXT NOT NULL, "venue" TEXT NOT NULL, "category" TEXT NOT NULL, "dateTime" TIMESTAMP(3) NOT NULL, "price" INTEGER NOT NULL, "seatsAvailable" INTEGER NOT NULL, "totalSeats" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Event_pkey" PRIMARY KEY ("id"))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Event_eventCode_key" ON "Event"("eventCode")`,
  `CREATE INDEX IF NOT EXISTS "Event_dateTime_idx" ON "Event"("dateTime")`,
  `CREATE TABLE IF NOT EXISTS "Booking" ("id" SERIAL NOT NULL, "userId" INTEGER NOT NULL, "eventId" INTEGER NOT NULL, "tickets" INTEGER NOT NULL, "totalPrice" INTEGER NOT NULL, "bookedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "status" TEXT NOT NULL DEFAULT 'CONFIRMED', "cancelledAt" TIMESTAMP(3), CONSTRAINT "Booking_pkey" PRIMARY KEY ("id"), CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE, CONSTRAINT "Booking_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE)`,
  `CREATE INDEX IF NOT EXISTS "Booking_userId_idx" ON "Booking"("userId")`,
  `CREATE INDEX IF NOT EXISTS "Booking_eventId_idx" ON "Booking"("eventId")`,
];

/** Creates the tables if they do not exist yet. Safe to call on every start-up. */
export async function ensureSchema(prisma: PrismaClient, databaseUrl: string): Promise<void> {
  const statements = isPostgresUrl(databaseUrl) ? postgres : sqlite;
  for (const statement of statements) {
    await prisma.$executeRawUnsafe(statement);
  }
}
