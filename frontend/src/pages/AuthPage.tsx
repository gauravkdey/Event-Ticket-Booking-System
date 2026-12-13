import { FormEvent, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { TextField } from '../components/Field';
import { TicketIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';

type Errors = Partial<Record<'name' | 'email' | 'password', string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const tab = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center rounded-xl border px-5 font-bold ${isActive ? 'border-ink bg-ink text-cream' : 'border-ink bg-transparent hover:bg-ink/5'}`;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const formRef = useRef<HTMLFormElement>(null);

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user && !busy) return <Navigate to={from} replace />;

  const set = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues((v) => ({ ...v, [field]: e.target.value }));

  function validate(): Errors {
    const found: Errors = {};
    if (!isLogin && !values.name.trim()) found.name = 'Enter your name';
    if (!EMAIL.test(values.email.trim())) found.email = 'Enter a valid email address';
    if (isLogin && !values.password) found.password = 'Enter your password';
    if (!isLogin && values.password.length < 8) found.password = 'Password must be at least 8 characters';
    return found;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    const firstInvalid = (['name', 'email', 'password'] as const).find((f) => found[f]);
    if (firstInvalid) {
      (formRef.current?.elements.namedItem(firstInvalid) as HTMLElement | null)?.focus();
      return;
    }
    setBusy(true);
    try {
      if (isLogin) await login(values.email.trim(), values.password);
      else await register(values.name.trim(), values.email.trim(), values.password);
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-[5fr_7fr]">
      <aside className="flex flex-col justify-between gap-10 bg-forest p-8 text-cream md:p-14">
        <p className="font-display text-4xl font-black">Stub</p>
        <div>
          <TicketIcon className="h-20 w-20 text-mustard md:h-28 md:w-28" />
          <p className="mt-6 font-display text-4xl font-black leading-[1.05] md:text-6xl">Good seats<br />don&apos;t wait.</p>
        </div>
        <p className="hidden text-cream/90 md:block">Book in under a minute.</p>
      </aside>

      <section className="px-6 py-10 md:px-16 md:py-20">
        <div className="mx-auto max-w-lg">
          <nav aria-label="Account" className="flex gap-3">
            <NavLink to="/login" className={tab}>Log in</NavLink>
            <NavLink to="/register" className={tab}>Register</NavLink>
          </nav>

          <h1 className="mt-10 font-display text-4xl font-bold">{isLogin ? 'Welcome back' : 'Create your account'}</h1>

          <form ref={formRef} onSubmit={submit} noValidate className="mt-6 space-y-5">
            {!isLogin && <TextField label="Name" name="name" autoComplete="name" placeholder="Your full name" value={values.name} onChange={set('name')} error={errors.name} />}
            <TextField label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={values.email} onChange={set('email')} error={errors.email} />
            <TextField label="Password" name="password" type="password" autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder="At least 8 characters" value={values.password} onChange={set('password')} error={errors.password} />

            {serverError && <p role="alert" className="rounded-lg bg-vermilion-600/10 px-3 py-2 font-medium text-vermilion-700">{serverError}</p>}

            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy ? 'One moment…' : isLogin ? 'Log in' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 text-ink-soft">
            {isLogin ? 'New here? ' : 'Already have an account? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-bold text-vermilion-700 underline underline-offset-4">
              {isLogin ? 'Create an account' : 'Log in instead'}
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
