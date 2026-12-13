import { RequestHandler, Router } from 'express';
import { BookingController } from '../controllers/booking.controller';

/** Mounted at /api. Every route needs a logged-in user. */
export function bookingRoutes(controller: BookingController, authenticate: RequestHandler): Router {
  const router = Router();
  router.post('/events/:id/book', authenticate, controller.book);
  router.get('/bookings/me', authenticate, controller.mine);
  router.post('/bookings/:id/cancel', authenticate, controller.cancel);
  return router;
}
