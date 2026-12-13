import { render, screen } from '@testing-library/react';
import { SeatsMeter } from './SeatsMeter';
import { makeEvent } from '../test/fixtures';

describe('SeatsMeter', () => {
  it('shows the label and exposes the value to assistive tech', () => {
    render(<SeatsMeter event={makeEvent({ seatsAvailable: 46, totalSeats: 300 })} />);
    expect(screen.getByText('46 seats left, going fast')).toBeInTheDocument();
    const meter = screen.getByRole('meter', { name: /seats left/i });
    expect(meter).toHaveAttribute('aria-valuenow', '46');
    expect(meter).toHaveAttribute('aria-valuemax', '300');
  });

  it('says there are no seats left when sold out', () => {
    render(<SeatsMeter event={makeEvent({ seatsAvailable: 0, totalSeats: 500 })} />);
    expect(screen.getByText('No seats left')).toBeInTheDocument();
  });

  it('marks the level so colour is not the only signal', () => {
    const { container } = render(<SeatsMeter event={makeEvent({ seatsAvailable: 186, totalSeats: 300 })} />);
    expect(container.querySelector('[data-level="plenty"]')).not.toBeNull();
  });
});
