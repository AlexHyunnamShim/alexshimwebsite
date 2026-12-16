import { useEffect, useRef, useState } from 'react';
import { site } from '../content/site';
import { Section } from './Section';
import './Resume.css';

type Status = 'waiting' | 'loading' | 'ready' | 'failed';

/**
 * The résumé, read in place. Its pages are drawn with pdf.js, because phone browsers won't show
 * a PDF inside a page; pdf.js is loaded only once the section comes near the screen.
 */
export function Resume() {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>('waiting');
  const [texts, setTexts] = useState<string[]>([]);

  // start loading when the section is about to be seen
  useEffect(() => {
    const el = host.current!;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setStatus((s) => (s === 'waiting' ? 'loading' : s));
          io.disconnect();
        }
      },
      { rootMargin: '600px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (status !== 'loading') return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (
          await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ).default;
        const doc = await pdfjs.getDocument({ url: site.resumeUrl }).promise;
        const el = host.current!;
        // drawn for the widest the column gets, so it stays sharp; CSS fits it to the column
        const width = Math.max(el.clientWidth, 680);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const found: string[] = [];
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const fit = width / page.getViewport({ scale: 1 }).width;
          const vp = page.getViewport({ scale: fit * dpr });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(vp.width);
          canvas.height = Math.floor(vp.height);
          canvas.className = 'resume__page';
          canvas.setAttribute('aria-hidden', 'true');
          await page.render({ canvas, viewport: vp }).promise;
          // into the space kept for it, so nothing below moves; a page more than expected is added
          const slot = el.children[n - 1] ?? el.appendChild(document.createElement('div'));
          slot.replaceChildren(canvas);
          const content = await page.getTextContent();
          found.push(
            content.items
              .map((i) => ('str' in i ? i.str : ''))
              .join(' ')
              .replace(/\s+/g, ' '),
          );
        }
        if (cancelled) return;
        setTexts(found);
        setStatus('ready');
      } catch {
        if (!cancelled) setStatus('failed');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status]);

  return (
    <Section id="resume" index="03" title="Résumé">
      <p className="resume__actions">
        <a className="text-link" href={site.resumeUrl} download="Alex-Shim-Resume.pdf">
          Download (PDF) ↓
        </a>
        <span aria-hidden="true"> · </span>
        <a className="text-link" href={site.resumeUrl} target="_blank" rel="noopener">
          Open in a new tab ↗
        </a>
      </p>
      {/* the note sits over the space kept for the pages, so its going moves nothing */}
      <div className="resume__view">
        {status !== 'ready' && (
          <p className="resume__note mono-meta" role="status">
            {status === 'failed'
              ? 'The résumé couldn’t be shown here; download it above.'
              : 'Loading the résumé…'}
          </p>
        )}
        <div ref={host} className="resume__pages">
          {Array.from({ length: site.resumePages.count }, (_, i) => (
            <div
              key={i}
              className="resume__slot"
              style={{ aspectRatio: `${site.resumePages.width} / ${site.resumePages.height}` }}
            />
          ))}
        </div>
      </div>
      {texts.map((t, i) => (
        <p key={i} className="visually-hidden">
          {t}
        </p>
      ))}
    </Section>
  );
}
