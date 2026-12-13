import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from './AuthContext';
import { api, tokenStore } from '../api/client';
import { demoUser } from '../test/render';

vi.mock('../api/client', async () => (await import('../test/api-mock')).clientModule());
const mocked = vi.mocked(api);

function Probe() {
  const { user, status, login, register, logout } = useAuth();
  return (
    <div>
      <p data-testid="status">{status}</p>
      <p data-testid="who">{user ? `${user.name}:${user.role}` : 'nobody'}</p>
      <button onClick={() => login('demo@stub.test', 'Demo@1234')}>login</button>
      <button onClick={() => register('Demo Guest', 'demo@stub.test', 'Demo@1234')}>register</button>
      <button onClick={logout}>logout</button>
    </div>
  );
}
const setup = () => render(<AuthProvider><Probe /></AuthProvider>);

describe('AuthProvider', () => {
  beforeEach(() => { vi.clearAllMocks(); tokenStore.clear(); });

  it('is ready and signed out when there is no saved token', async () => {
    setup();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'));
    expect(screen.getByTestId('who')).toHaveTextContent('nobody');
    expect(mocked.me).not.toHaveBeenCalled();
  });

  it('restores the session from a saved token', async () => {
    tokenStore.set('saved');
    mocked.me.mockResolvedValue(demoUser);
    setup();
    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Demo Guest:USER'));
  });

  it('forgets a token the server no longer accepts', async () => {
    tokenStore.set('stale');
    mocked.me.mockRejectedValue(new Error('401'));
    setup();
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('ready'));
    expect(tokenStore.get()).toBeNull();
    expect(screen.getByTestId('who')).toHaveTextContent('nobody');
  });

  it('logs in, saving the token', async () => {
    mocked.login.mockResolvedValue({ token: 'new-token', user: demoUser });
    setup();
    await userEvent.click(screen.getByText('login'));
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Demo Guest:USER'));
    expect(tokenStore.get()).toBe('new-token');
  });

  it('registers and is signed in straight away', async () => {
    mocked.register.mockResolvedValue({ token: 'reg-token', user: demoUser });
    setup();
    await userEvent.click(screen.getByText('register'));
    await waitFor(() => expect(screen.getByTestId('who')).toHaveTextContent('Demo Guest'));
    expect(mocked.register).toHaveBeenCalledWith('Demo Guest', 'demo@stub.test', 'Demo@1234');
  });

  it('logs out and clears the token', async () => {
    mocked.login.mockResolvedValue({ token: 't', user: demoUser });
    setup();
    await userEvent.click(screen.getByText('login'));
    await userEvent.click(screen.getByText('logout'));
    expect(screen.getByTestId('who')).toHaveTextContent('nobody');
    expect(tokenStore.get()).toBeNull();
  });

  it('signs out when the API reports an expired session', async () => {
    mocked.login.mockResolvedValue({ token: 't', user: demoUser });
    setup();
    await userEvent.click(screen.getByText('login'));
    act(() => { window.dispatchEvent(new Event('stub:unauthorized')); });
    expect(screen.getByTestId('who')).toHaveTextContent('nobody');
  });
});
