export type Role = 'USER' | 'ADMIN';
export type Category = 'CONCERT' | 'CONFERENCE' | 'SPORTS' | 'THEATRE';
export const CATEGORIES: Category[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: number;
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string; // ISO string
  price: number;
  seatsAvailable: number;
  totalSeats: number;
}

export interface Booking {
  id: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'CONFIRMED' | 'CANCELLED';
  cancelledAt: string | null;
  event: Pick<EventItem, 'id' | 'eventCode' | 'name' | 'venue' | 'category' | 'dateTime'>;
}

export interface SearchParams {
  q?: string;
  category?: Category;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  price: number;
  seatsAvailable?: number;
}
