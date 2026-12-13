import { ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

interface Props {
  /** id of the element that titles the dialog */
  labelledBy: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Accessible modal: labelled, traps Tab, closes on Escape or backdrop click,
 * locks page scroll, and hands focus back to whatever opened it.
 */
export function Modal({ labelledBy, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(document.activeElement);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current!;
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    (focusable()[0] ?? dialog).focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      } else if (event.key === 'Tab') {
        const items = focusable();
        if (items.length === 0) return event.preventDefault();
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (!dialog.contains(active) || (event.shiftKey && active === first)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener.current instanceof HTMLElement && document.contains(opener.current)) opener.current.focus();
    };
  }, []);

  return createPortal(
    <div
      data-testid="modal-backdrop"
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className="w-full max-w-md rounded-3xl bg-paper p-6 shadow-[0_8px_0_0_var(--color-edge)] sm:p-8"
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
