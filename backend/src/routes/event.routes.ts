import { RequestHandler, Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { requireRole } from '../middleware/auth';

interface Guards {
  authenticate: RequestHandler;
}

/** Mounted at /api/events. Note: /search must be declared before /:id routes. */
export function eventRoutes(controller: EventController, { authenticate }: Guards): Router {
  const router = Router();
  const admin = [authenticate, requireRole('ADMIN')];
  router.get('/', controller.list);
  router.get('/search', controller.search);
  router.post('/', ...admin, controller.create);
  router.put('/:id', ...admin, controller.update);
  router.delete('/:id', ...admin, controller.remove);
  router.post('/:id/add-seats', ...admin, controller.addSeats);
  return router;
}

/** Mounted at /api/admin/events. */
export function adminEventRoutes(controller: EventController, { authenticate }: Guards): Router {
  const router = Router();
  router.get('/', authenticate, requireRole('ADMIN'), controller.listAll);
  return router;
}
