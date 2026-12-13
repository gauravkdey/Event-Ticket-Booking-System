import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TicketIcon } from './Icons';

const link = ({ isActive }: { isActive: boolean }) =>
  `border-b-[3px] px-1 py-2 font-medium ${isActive ? 'border-vermilion font-bold' : 'border-transparent hover:border-line'}`;

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('mousedown', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('mousedown', close);
    };
  }, [open]);

  return (
    <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5 sm:px-8">
      <Link to="/" aria-label="Stub home" className="flex items-center gap-2 font-display text-3xl font-black">
        <TicketIcon className="h-7 w-7 text-vermilion" />
        Stub
      </Link>

      <div className="flex items-center gap-4 sm:gap-6">
        <nav aria-label="Main" className="flex items-center gap-3 sm:gap-6">
          <NavLink to="/" end className={link}>Events</NavLink>
          {user && <NavLink to="/bookings" className={link}>My bookings</NavLink>}
          {user?.role === 'ADMIN' && <NavLink to="/backstage" className={link}>Backstage</NavLink>}
          {!user && <NavLink to="/login" className={link}>Log in</NavLink>}
        </nav>

        {user && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded={open}
              aria-haspopup="true"
              onClick={() => setOpen((v) => !v)}
              className="grid h-11 w-11 place-items-center rounded-full bg-forest font-bold text-cream"
            >
              {user.name.trim().charAt(0).toUpperCase()}
            </button>
            {open && (
              <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-edge bg-paper p-4 shadow-[0_6px_0_0_var(--color-edge)]">
                <p className="truncate font-bold">{user.name}</p>
                <p className="truncate text-sm text-ink-soft">{user.email}</p>
                <button type="button" onClick={logout} className="mt-3 w-full rounded-xl border border-ink px-4 py-2 font-bold hover:bg-ink/5">
                  Log out
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
