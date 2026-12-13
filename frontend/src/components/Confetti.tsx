import { CSSProperties, useEffect, useMemo } from 'react';

const COLOURS = ['#e4572e', '#f2b134', '#1f4d3f', '#1b1a17', '#fbf6ee'];
const PIECES = 44;
const TOTAL_MS = 3200;

interface Props {
  /** Called when the burst is over so the parent can remove it. */
  onDone: () => void;
}

/** A short celebratory burst. Decorative only; hidden for people who prefer reduced motion (see index.css). */
export function Confetti({ onDone }: Props) {
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        key: i,
        style: {
          left: `${Math.random() * 100}%`,
          width: `${6 + Math.random() * 6}px`,
          height: `${10 + Math.random() * 8}px`,
          background: COLOURS[i % COLOURS.length],
          borderRadius: i % 3 === 0 ? '50%' : '2px',
          border: '1px solid rgba(27,26,23,.15)',
          '--drift': `${(Math.random() - 0.5) * 240}px`,
          '--spin': `${360 + Math.random() * 720}deg`,
          '--dur': `${1.8 + Math.random() * 0.9}s`,
          '--delay': `${Math.random() * 0.4}s`,
        } as CSSProperties,
      })),
    [],
  );

  useEffect(() => {
    const timer = setTimeout(onDone, TOTAL_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60] overflow-hidden">
      {pieces.map((piece) => (
        <span key={piece.key} className="confetti-piece absolute top-0 block" style={piece.style} />
      ))}
    </div>
  );
}
