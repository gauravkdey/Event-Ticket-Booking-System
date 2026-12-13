/** Small inline ticket mark used in the logo and the sign-in panel. */
export function TicketIcon({ className = '', title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round"
      className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <path d="M4 9h24v5a2.5 2.5 0 0 0 0 5v5H4v-5a2.5 2.5 0 0 0 0-5z" />
      <path d="M19 10.5v11" strokeDasharray="2.2 2.6" />
    </svg>
  );
}
