import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Navbar } from './Navbar';
import { adminUser, demoUser, renderWithProviders } from '../test/render';

describe('Navbar', () => {
  it('offers sign-in to visitors', () => {
    renderWithProviders(<Navbar />);
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
    expect(screen.queryByRole('link', { name: 'My bookings' })).not.toBeInTheDocument();
  });

  it('shows Events and My bookings, but not Backstage, to normal users', () => {
    renderWithProviders(<Navbar />, { user: demoUser });
    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Backstage' })).not.toBeInTheDocument();
  });

  it('shows Backstage to admins', () => {
    renderWithProviders(<Navbar />, { user: adminUser });
    expect(screen.getByRole('link', { name: 'Backstage' })).toHaveAttribute('href', '/backstage');
  });

  it('marks the current page', () => {
    renderWithProviders(<Navbar />, { user: demoUser, route: '/bookings' });
    expect(screen.getByRole('link', { name: 'My bookings' })).toHaveAttribute('aria-current', 'page');
  });

  it('opens an account menu with the initial, name and a log out button', async () => {
    const { auth } = renderWithProviders(<Navbar />, { user: demoUser });
    const trigger = screen.getByRole('button', { name: /account menu/i });
    expect(trigger).toHaveTextContent('D');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('demo@stub.test')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /log out/i }));
    expect(auth.logout).toHaveBeenCalled();
  });
});
