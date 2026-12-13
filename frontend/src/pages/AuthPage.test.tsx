import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import { AuthPage } from './AuthPage';
import { ApiError } from '../api/client';
import { renderWithProviders } from '../test/render';

const tree = (
  <Routes>
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/" element={<p>Home page</p>} />
  </Routes>
);

describe('AuthPage', () => {
  it('shows a labelled log in form', () => {
    renderWithProviders(tree, { route: '/login' });
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });

  it('explains what is wrong instead of calling the server', async () => {
    const { auth } = renderWithProviders(tree, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('logs in and goes to the home page', async () => {
    const { auth } = renderWithProviders(tree, { route: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'demo@stub.test');
    await userEvent.type(screen.getByLabelText('Password'), 'Demo@1234');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument());
    expect(auth.login).toHaveBeenCalledWith('demo@stub.test', 'Demo@1234');
  });

  it('shows the server message when the credentials are wrong', async () => {
    renderWithProviders(tree, {
      route: '/login',
      auth: { login: vi.fn().mockRejectedValue(new ApiError('Email or password is incorrect', 401, 'INVALID_CREDENTIALS')) },
    });
    await userEvent.type(screen.getByLabelText('Email'), 'demo@stub.test');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
  });

  it('switches to the register form with the Register tab', async () => {
    renderWithProviders(tree, { route: '/login' });
    await userEvent.click(screen.getByRole('link', { name: 'Register' }));
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('requires a name and an 8 character password to register', async () => {
    const { auth } = renderWithProviders(tree, { route: '/register' });
    await userEvent.type(screen.getByLabelText('Email'), 'new@stub.test');
    await userEvent.type(screen.getByLabelText('Password'), 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Enter your name')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('registers and lands on the home page', async () => {
    const { auth } = renderWithProviders(tree, { route: '/register' });
    await userEvent.type(screen.getByLabelText('Name'), 'Asha Verma');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@stub.test');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!x');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument());
    expect(auth.register).toHaveBeenCalledWith('Asha Verma', 'asha@stub.test', 'Passw0rd!x');
  });

  it('says when an email is already registered', async () => {
    renderWithProviders(tree, {
      route: '/register',
      auth: { register: vi.fn().mockRejectedValue(new ApiError('An account with this email already exists', 409, 'EMAIL_TAKEN')) },
    });
    await userEvent.type(screen.getByLabelText('Name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), 'asha@stub.test');
    await userEvent.type(screen.getByLabelText('Password'), 'Passw0rd!x');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already exists');
  });
});
