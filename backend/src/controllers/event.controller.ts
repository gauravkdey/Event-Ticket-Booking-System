import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { parseId } from '../schemas/common';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from '../schemas/event.schemas';

export class EventController {
  constructor(private readonly events: EventService) {}

  list = async (_req: Request, res: Response) => {
    res.json({ events: await this.events.listUpcoming() });
  };

  search = async (req: Request, res: Response) => {
    const filters = searchEventsSchema.parse(req.query);
    res.json({ events: await this.events.search(filters) });
  };

  listAll = async (_req: Request, res: Response) => {
    res.json({ events: await this.events.listAll() });
  };

  create = async (req: Request, res: Response) => {
    const event = await this.events.create(createEventSchema.parse(req.body));
    res.status(201).json({ event });
  };

  update = async (req: Request, res: Response) => {
    const event = await this.events.update(parseId(req.params.id), updateEventSchema.parse(req.body));
    res.json({ event });
  };

  remove = async (req: Request, res: Response) => {
    await this.events.remove(parseId(req.params.id));
    res.status(204).end();
  };

  addSeats = async (req: Request, res: Response) => {
    const { seats } = addSeatsSchema.parse(req.body);
    const event = await this.events.addSeats(parseId(req.params.id), seats);
    res.json({ event });
  };
}
