import { Link, Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-7xl px-5 pb-16 sm:px-8">
        <Outlet />
      </main>
    </>
  );
}

export function NotFoundPage() {
  return (
    <section className="py-20 text-center">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">This page is not on the programme</h1>
      <p className="mt-3 text-ink-soft">The address may be wrong, or the page has moved.</p>
      <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-vermilion-600 px-5 font-bold text-white hover:bg-vermilion-700">
        Back to events
      </Link>
    </section>
  );
}
