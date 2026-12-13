import { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext, AuthContextValue } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import type { User } from '../types';

export const demoUser: User = { id: 2, name: 'Demo Guest', email: 'demo@stub.test', role: 'USER' };
export const adminUser: User = { id: 1, name: 'Gagan Admin', email: 'admin@stub.test', role: 'ADMIN' };

interface Options {
  route?: string;
  user?: User | null;
  auth?: Partial<AuthContextValue>;
}

/** Renders with router, toasts and a fake signed-in (or signed-out) user. */
export function renderWithProviders(ui: ReactElement, { route = '/', user = null, auth }: Options = {}) {
  const value: AuthContextValue = {
    user,
    status: 'ready',
    login: vi.fn().mockResolvedValue(undefined),
    register: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    ...auth,
  };
  return {
    auth: value,
    ...render(
      <ToastProvider>
        <AuthContext.Provider value={value}>
          <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>,
    ),
  };
}
