import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from './App';
import { api, tokenStore } from './api/client';
import { makeEvent } from './test/fixtures';

vi.mock('./api/client', async () => (await import('./test/api-mock')).clientModule());
const mocked = vi.mocked(api);

describe('App', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tokenStore.clear();
    mocked.searchEvents.mockResolvedValue([makeEvent()]);
  });

  it('lets visitors browse events without logging in', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Midnight Raga Live' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
  });

  it('sends visitors who open My bookings to the login page', async () => {
    render(<MemoryRouter initialEntries={['/bookings']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  });

  it('has a skip link and a main landmark for keyboard and screen reader users', async () => {
    render(<MemoryRouter initialEntries={['/']}><App /></MemoryRouter>);
    expect(await screen.findByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('shows a not-found page for unknown addresses', async () => {
    render(<MemoryRouter initialEntries={['/nope']}><App /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'This page is not on the programme' })).toBeInTheDocument();
  });
});
