import bcrypt from 'bcrypt';
import request from 'supertest';
import { Express } from 'express';
import { PrismaClient } from '@prisma/client';

let counter = 0;

/** Registers a new user through the API and returns the token + user. */
export async function registerUser(app: Express, overrides: Partial<{ name: string; email: string; password: string }> = {}) {
  counter += 1;
  const body = { name: `User ${counter}`, email: `user${counter}-${Date.now()}@example.com`, password: 'Passw0rd!x', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token as string, user: res.body.user, credentials: body };
}

/** Creates an ADMIN directly in the database (the API never lets anyone pick their own role). */
export async function createAdmin(app: Express, prisma: PrismaClient) {
  counter += 1;
  const email = `admin${counter}-${Date.now()}@example.com`;
  const password = 'Adm1n-pass!';
  await prisma.user.create({ data: { name: 'Admin', email, passwordHash: await bcrypt.hash(password, 4), role: 'ADMIN' } });
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return { token: res.body.token as string, user: res.body.user };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
