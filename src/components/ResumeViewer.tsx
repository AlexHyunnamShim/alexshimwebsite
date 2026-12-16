import { useEffect, useRef, useState } from 'react';
import { site } from '../content/site';
import './ResumeViewer.css';

type Status = 'loading' | 'ready' | 'failed';

/**
 * "View résumé": the PDF read in place, in a modal, without downloading it. Its pages are drawn
 * with pdf.js, because phone browsers won't show a PDF inside a page. pdf.js is loaded only
 * when the viewer is first opened.
 */
export function ResumeViewer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>('loading');
  const [texts, setTexts] = useState<string[]>([]);

  const show = () => {
    dialog.current?.showModal();
    // focus starts on Close, so the viewer can be shut straight away
    closer.current?.focus();
    setOpen(true);
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    if (!open || status === 'ready') return;
    let cancelled = false;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (
          await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ).default;
        const doc = await pdfjs.getDocument({ url: site.resumeUrl }).promise;
        const host = pages.current!;
        const width = host.clientWidth || 800;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const found: string[] = [];
        host.replaceChildren();
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const fit = width / page.getViewport({ scale: 1 }).width;
          const vp = page.getViewport({ scale: fit * dpr });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(vp.width);
          canvas.height = Math.floor(vp.height);
          canvas.className = 'resume-viewer__page';
          canvas.setAttribute('aria-hidden', 'true');
          host.append(canvas);
          await page.render({ canvas, viewport: vp }).promise;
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
  }, [open, status]);

  return (
    <>
      <button type="button" className="text-link resume-viewer__open" onClick={show}>
        View résumé
      </button>
      <dialog
        ref={dialog}
        className="resume-viewer"
        aria-labelledby="resume-viewer-title"
        onClose={() => setOpen(false)}
        // a click on the backdrop (the dialog itself, outside its sheet) closes it
        onClick={(e) => e.target === e.currentTarget && close()}
        // Escape closes the viewer only, not the landing behind it
        onKeyDown={(e) => e.key === 'Escape' && e.stopPropagation()}
      >
        <div className="resume-viewer__sheet">
          <header className="resume-viewer__bar">
            <h2 id="resume-viewer-title" className="mono-meta">
              Résumé<span className="resume-viewer__who"> · Alex Shim</span>
            </h2>
            <a className="mono-meta" href={site.resumeUrl} download="Alex-Shim-Resume.pdf">
              Download ↓
            </a>
            <button ref={closer} type="button" className="mono-meta" onClick={close}>
              Close <span aria-hidden="true">✕</span>
            </button>
          </header>
          {/* focusable, so its pages scroll with the arrow keys */}
          <div className="resume-viewer__body" tabIndex={0} role="region" aria-label="Résumé pages">
            {status === 'loading' && <p className="resume-viewer__note mono-meta">Loading…</p>}
            {status === 'failed' && (
              <p className="resume-viewer__note mono-meta">
                The résumé couldn&rsquo;t be shown here.{' '}
                <a href={site.resumeUrl} target="_blank" rel="noopener">
                  Open the PDF
                </a>
              </p>
            )}
            <div ref={pages} className="resume-viewer__pages" />
            {texts.map((t, i) => (
              <p key={i} className="visually-hidden">
                {t}
              </p>
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}
