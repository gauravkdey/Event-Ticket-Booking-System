import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { adminUser, demoUser, renderWithProviders } from '../test/render';

const tree = (admin?: boolean) => (
  <Routes>
    <Route path="/" element={<p>Home page</p>} />
    <Route path="/login" element={<p>Login page</p>} />
    <Route path="/secret" element={<ProtectedRoute admin={admin}><p>Secret page</p></ProtectedRoute>} />
  </Routes>
);

describe('ProtectedRoute', () => {
  it('sends signed-out visitors to the login page', () => {
    renderWithProviders(tree(), { route: '/secret' });
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('shows the page to signed-in users', () => {
    renderWithProviders(tree(), { route: '/secret', user: demoUser });
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });

  it('keeps normal users out of admin pages', () => {
    renderWithProviders(tree(true), { route: '/secret', user: demoUser });
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin pages', () => {
    renderWithProviders(tree(true), { route: '/secret', user: adminUser });
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });

  it('waits while the session is being restored instead of redirecting', () => {
    renderWithProviders(tree(), { route: '/secret', auth: { status: 'loading' } });
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
  });
});
