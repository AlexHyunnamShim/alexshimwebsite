/* ---------- prototype frame recorder (?measure) ---------- */

export interface FrameLog {
  label: string;
  intervals: number[];
  longFrames: number;
}
declare global {
  interface Window {
    __frames?: FrameLog[];
  }
}
export function recordFrames(label: string) {
  if (typeof window === 'undefined' || !new URLSearchParams(location.search).has('measure')) {
    return () => {};
  }
  const log: FrameLog = { label, intervals: [], longFrames: 0 };
  performance.mark(`${label}:start`);
  let last = performance.now();
  let raf = requestAnimationFrame(function tick(now) {
    log.intervals.push(now - last);
    last = now;
    raf = requestAnimationFrame(tick);
  });
  const po =
    'PerformanceObserver' in window &&
    PerformanceObserver.supportedEntryTypes?.includes('long-animation-frame')
      ? new PerformanceObserver((l) => (log.longFrames += l.getEntries().length))
      : null;
  po?.observe({ type: 'long-animation-frame' });
  return () => {
    cancelAnimationFrame(raf);
    po?.disconnect();
    performance.mark(`${label}:end`);
    (window.__frames ??= []).push(log);
  };
}
