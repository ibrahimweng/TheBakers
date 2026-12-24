// Every page: a short label, the title, optional progress and intro, then the content.
// The title takes focus when the page opens, so screen readers announce where the customer is.

import { useEffect, useRef, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { soft } from './ui';

export function Screen({ kicker, title, lede, progress, children, wide }: { kicker?: string; title: string; lede?: ReactNode; progress?: number; children: ReactNode; wide?: boolean }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    h.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);
  return (
    <div className={`screen ${wide ? 'wide' : ''}`}>
      {progress !== undefined && (
        <div className="progress" role="progressbar" aria-label="Quote progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <motion.span initial={false} animate={{ scaleX: progress }} transition={soft} />
        </div>
      )}
      {kicker && <p className="kicker">{kicker}</p>}
      <h1 ref={h} tabIndex={-1} className="screen-title">{title}</h1>
      {lede && <p className="lede">{lede}</p>}
      {children}
    </div>
  );
}
