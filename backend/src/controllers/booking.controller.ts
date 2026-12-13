import { Request, Response } from 'express';
import { BookingService } from '../services/booking.service';
import { bookSchema } from '../schemas/booking.schemas';
import { parseId } from '../schemas/common';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = async (req: Request, res: Response) => {
    const eventId = parseId(req.params.id);
    const { tickets } = bookSchema.parse(req.body);
    const booking = await this.bookings.book(req.user!.id, eventId, tickets);
    res.status(201).json({ booking });
  };

  mine = async (req: Request, res: Response) => {
    res.json({ bookings: await this.bookings.listForUser(req.user!.id) });
  };

  cancel = async (req: Request, res: Response) => {
    const booking = await this.bookings.cancel(req.user!.id, parseId(req.params.id));
    res.json({ booking });
  };
}
