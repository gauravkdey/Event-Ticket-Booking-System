import { formatEventDate, formatPrice, formatShortDate, fromDateTimeLocal, pluralize, toDateTimeLocal } from './format';

describe('format helpers', () => {
  it('formats rupees with Indian digit grouping', () => {
    expect(formatPrice(1499)).toBe('₹1,499');
    expect(formatPrice(0)).toBe('₹0');
    expect(formatPrice(125000)).toBe('₹1,25,000');
  });

  it('formats an event date like "Sun 20 Dec · 7:30 PM"', () => {
    expect(formatEventDate('2026-12-20T14:00:00.000Z')).toBe('Sun 20 Dec · 7:30 PM');
    expect(formatEventDate('2027-01-12T03:30:00.000Z')).toBe('Tue 12 Jan · 9:00 AM');
  });

  it('formats a short date like "8 Dec"', () => {
    expect(formatShortDate('2026-12-08T10:00:00.000Z')).toBe('8 Dec');
  });

  it('pluralises counts', () => {
    expect(pluralize(1, 'ticket')).toBe('1 ticket');
    expect(pluralize(2, 'ticket')).toBe('2 tickets');
    expect(pluralize(0, 'seat')).toBe('0 seats');
  });

  it('converts between ISO and <input type="datetime-local"> values', () => {
    expect(toDateTimeLocal('2026-12-20T14:00:00.000Z')).toBe('2026-12-20T19:30');
    expect(fromDateTimeLocal('2026-12-20T19:30')).toBe('2026-12-20T14:00:00.000Z');
  });
});
