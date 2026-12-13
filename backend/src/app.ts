import cors from 'cors';
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { Express } from 'express';
import helmet from 'helmet';
import { PrismaClient } from '@prisma/client';
import { AppConfig } from './config/env';
import { AuthController } from './controllers/auth.controller';
import { apiNotFound, errorHandler } from './middleware/error-handler';
import { requireAuth } from './middleware/auth';
import { BookingController } from './controllers/booking.controller';
import { BookingService } from './services/booking.service';
import { PrismaBookingRepository } from './repositories/prisma-booking.repository';
import { bookingRoutes } from './routes/booking.routes';
import { EventController } from './controllers/event.controller';
import { isPostgresUrl } from './config/prisma';
import { PrismaEventRepository } from './repositories/prisma-event.repository';
import { PrismaUserRepository } from './repositories/prisma-user.repository';
import { adminEventRoutes, eventRoutes } from './routes/event.routes';
import { EventService } from './services/event.service';
import { authRoutes } from './routes/auth.routes';
import { AuthService } from './services/auth.service';
import { TokenService } from './services/token.service';

export interface AppDeps {
  prisma: PrismaClient;
  config: AppConfig;
  /** Injectable clock so tests can control "now". */
  clock?: () => Date;
}

/** Composition root: wires repositories -> services -> controllers -> routes. */
export function createApp({ prisma, config, clock = () => new Date() }: AppDeps): Express {
  // repositories
  const userRepository = new PrismaUserRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma, isPostgresUrl(config.databaseUrl));

  // services
  const tokens = new TokenService(config.jwtSecret, config.jwtExpiresIn);
  const authService = new AuthService(userRepository, { bcryptRounds: config.bcryptRounds }, tokens);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(bookingRepository, clock);

  // middleware + controllers
  const authenticate = requireAuth(tokens, userRepository);
  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);

  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authController, authenticate));
  app.use('/api/events', eventRoutes(eventController, { authenticate }));
  app.use('/api', bookingRoutes(bookingController, authenticate));
  app.use('/api/admin/events', adminEventRoutes(eventController, { authenticate }));

  app.use('/api', apiNotFound);

  // Production: the same server also delivers the built React app (single deployable unit).
  if (config.staticDir && existsSync(path.join(config.staticDir, 'index.html'))) {
    const indexHtml = path.resolve(config.staticDir, 'index.html');
    app.use(express.static(path.resolve(config.staticDir), { maxAge: '1h' }));
    // Client-side routes (/bookings, /backstage...) must load the app shell.
    app.use((req, res, next) => (req.method === 'GET' || req.method === 'HEAD' ? res.sendFile(indexHtml) : next()));
  }

  app.use(errorHandler);
  return app;
}
