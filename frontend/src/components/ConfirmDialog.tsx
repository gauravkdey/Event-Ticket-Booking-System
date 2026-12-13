import { useId, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface Props {
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}

/** "Are you sure?" dialog. The caller decides what happens on failure (usually close + toast). */
export function ConfirmDialog({ title, body, confirmLabel, cancelLabel, danger, onConfirm, onCancel }: Props) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal labelledBy={titleId} onClose={onCancel}>
      <h2 id={titleId} className="font-display text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-ink-soft">{body}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onCancel} disabled={busy}>{cancelLabel}</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={confirm} disabled={busy}>{busy ? 'Please wait…' : confirmLabel}</Button>
      </div>
    </Modal>
  );
}
