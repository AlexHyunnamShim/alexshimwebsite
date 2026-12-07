import { useEffect, useState } from 'react';

export interface TypewriterOptions {
  typeMs?: number;
  deleteMs?: number;
  holdMs?: number;
  /** Pause after a word is fully deleted, before typing the next. */
  gapMs?: number;
  /** Delay before the very first word starts typing. */
  startDelayMs?: number;
  /** Delay before deleting the very first word (so it reads as the main title). */
  firstHoldMs?: number;
  disabled?: boolean;
}

type Phase = 'typing' | 'holding' | 'deleting';

/**
 * Types each word letter by letter, holds, deletes it, then moves to the next (looping).
 * When `disabled`, returns the first word in full and never animates.
 */
export function useTypewriter(words: string[], opts: TypewriterOptions = {}) {
  const {
    typeMs = 75,
    deleteMs = 38,
    holdMs = 1600,
    gapMs = 350,
    startDelayMs = 400,
    firstHoldMs = 2600,
    disabled = false,
  } = opts;

  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(0);
  const [phase, setPhase] = useState<Phase>('typing');
  const [started, setStarted] = useState(false);
  const [cycled, setCycled] = useState(false);

  const word = words[index] ?? '';

  useEffect(() => {
    if (disabled) return;
    let delay: number;
    let next: () => void;

    if (!started) {
      delay = startDelayMs;
      next = () => setStarted(true);
    } else if (phase === 'typing') {
      if (length < word.length) {
        // slight human jitter
        delay = typeMs + Math.random() * typeMs * 0.6;
        next = () => setLength((l) => l + 1);
      } else {
        delay = 0;
        next = () => setPhase('holding');
      }
    } else if (phase === 'holding') {
      delay = index === 0 && !cycled ? firstHoldMs : holdMs;
      next = () => setPhase('deleting');
    } else if (length > 0) {
      delay = deleteMs;
      next = () => setLength((l) => l - 1);
    } else {
      delay = gapMs;
      next = () => {
        const nextIndex = (index + 1) % words.length;
        if (nextIndex === 0) setCycled(true);
        setIndex(nextIndex);
        setPhase('typing');
      };
    }

    const id = window.setTimeout(next, delay);
    return () => window.clearTimeout(id);
  }, [
    disabled,
    started,
    phase,
    length,
    word.length,
    index,
    cycled,
    words.length,
    typeMs,
    deleteMs,
    holdMs,
    gapMs,
    startDelayMs,
    firstHoldMs,
  ]);

  if (disabled) return { text: words[0] ?? '', isDone: true };
  return { text: word.slice(0, length), isDone: phase === 'holding' };
}
