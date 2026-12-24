// The small moments: the quote bakes in an oven, the price rolls to its new value,
// ticks draw themselves, and the covered page glows.

import { useEffect, useMemo, useRef } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { EASE, EASE_OUT } from './ui';
export { Tick } from './ui';
import { Bakery } from './Bakery';

/* ---------- 06: the quote bakes ---------- */

/** An oven whose loaf rises and browns as the four quote steps finish. */
export function Oven({ stage, total }: { stage: number; total: number }) {
  const k = Math.max(0, Math.min(1, (stage + 0.7) / total));
  const temp = Math.round(20 + k * 160);
  return (
    <div className="oven" aria-hidden>
      <svg viewBox="0 0 180 176" width="100%" height="100%" focusable="false">
        <g className="oven-heat" style={{ opacity: 0.25 + k * 0.75 }}>
          <path d="M66 18 q-5 -5 0 -10 q5 -5 0 -10" />
          <path d="M90 18 q-5 -5 0 -10 q5 -5 0 -10" />
          <path d="M114 18 q-5 -5 0 -10 q5 -5 0 -10" />
        </g>
        <rect className="oven-body" x="12" y="24" width="156" height="134" rx="16" />
        <line className="oven-rule" x1="12" y1="52" x2="168" y2="52" />
        <circle className="oven-knob" cx="36" cy="38" r="6.5" />
        <motion.line className="oven-dial" x1="36" y1="38" x2="36" y2="33" animate={{ rotate: -90 + k * 210 }} transition={{ duration: 0.7, ease: EASE_OUT }} style={{ transformBox: 'view-box', originX: '36px', originY: '38px' }} />
        <circle className="oven-knob" cx="58" cy="38" r="6.5" />
        <rect className="oven-display" x="106" y="30" width="48" height="16" rx="5" />
        <text className="oven-temp" x="130" y="38.5" dominantBaseline="central" textAnchor="middle">{temp}°</text>
        <rect className="oven-handle" x="56" y="58" width="68" height="4.5" rx="2.25" />
        <rect className="oven-window" x="30" y="70" width="120" height="72" rx="12" />
        <motion.rect className="oven-warm" x="30" y="70" width="120" height="72" rx="12" animate={{ opacity: 0.12 + k * 0.6 }} transition={{ duration: 0.7, ease: EASE }} />
        <line className="oven-tray" x1="40" y1="130" x2="140" y2="130" />
        <motion.g animate={{ scaleY: 0.32 + k * 0.68, scaleX: 0.82 + k * 0.18 }} transition={{ type: 'spring', stiffness: 90, damping: 14 }} style={{ transformBox: 'fill-box', originX: 0.5, originY: 1 }}>
          <motion.path className="oven-loaf" d="M58 130 C58 96 122 96 122 130 Z" animate={{ fill: k > 0.8 ? '#f1f9a6' : '#ffffff' }} transition={{ duration: 0.8 }} />
        </motion.g>
        <motion.path className="oven-score" d="M74 116 l7 -7 M87 114 l7 -7 M100 116 l7 -7" initial={{ pathLength: 0 }} animate={{ pathLength: k > 0.8 ? 1 : 0 }} transition={{ duration: 0.5, ease: EASE }} />
        <rect className="oven-foot" x="30" y="158" width="16" height="6" rx="2" />
        <rect className="oven-foot" x="134" y="158" width="16" height="6" rx="2" />
      </svg>
    </div>
  );
}

/* ---------- 09: the price rolls ---------- */

const CELLS = Array.from({ length: 20 }, (_, i) => i % 10);

/** One digit on a little drum. It always turns forward, so 5 to 2 goes 6, 7, 8, 9, 0, 1, 2. */
function Digit({ d, delay }: { d: number; delay: number }) {
  const pos = useMotionValue(0);
  const at = useRef(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const from = at.current;
    const to = d >= from ? d : d + 10;
    at.current = d;
    if (reduce) { pos.set(d); return; }
    const run = animate(pos, to, { duration: 0.95, delay, ease: EASE_OUT, onComplete: () => { if (to >= 10) pos.set(to - 10); } });
    return () => run.stop();
  }, [d, delay, pos, reduce]);
  const y = useTransform(pos, (v) => `${-v * 5}%`);
  return (
    <span className="roll-digit">
      <motion.span className="roll-drum" style={{ y }}>
        {CELLS.map((c, i) => <span key={i}>{c}</span>)}
      </motion.span>
    </span>
  );
}

/** "£82" with each digit rolling into place. Screen readers get the plain text. */
export function RollingPrice({ text }: { text: string }) {
  const chars = text.split('');
  const digits = chars.filter((c) => /\d/.test(c)).length;
  let seen = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="roll" aria-hidden>
        {chars.map((c, i) => {
          if (!/\d/.test(c)) return <span key={`c${i}`}>{c}</span>;
          const fromRight = digits - seen++;
          return <Digit key={`d${fromRight}`} d={Number(c)} delay={(seen - 1) * 0.09} />;
        })}
      </span>
    </>
  );
}

/* ---------- 12: covered ---------- */

/** The shop at night with its lights on: a soft solar glow breathing round the edge and a few
 *  warm dots drifting up. No confetti. */
export function CoveredHero({ fresh }: { fresh: boolean }) {
  const dots = useMemo(() => Array.from({ length: 16 }, (_, i) => {
    const r = (n: number) => { const x = Math.sin((i + 1) * 9301 + n * 49297) * 233280; return x - Math.floor(x); };
    return { x: `${5 + r(1) * 90}%`, s: `${2 + r(2) * 4}px`, d: `${7 + r(3) * 7}s`, dl: `${-r(4) * 12}s`, dx: `${(r(5) - 0.5) * 60}px`, o: (0.35 + r(6) * 0.55).toFixed(2), soft: r(7) > 0.6 };
  }), []);
  return (
    <motion.div className={`covered ${fresh ? 'is-fresh' : ''}`} aria-hidden initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE_OUT }}>
      <div className="cv-glow"><i className="edge" /><i className="floor" /></div>
      <div className="cv-dots">
        {dots.map((d, i) => <i key={i} className={d.soft ? 'soft' : ''} style={{ '--x': d.x, '--s': d.s, '--d': d.d, '--dl': d.dl, '--dx': d.dx, '--o': d.o } as React.CSSProperties} />)}
      </div>
      <Bakery theme="dark" lit className="cv-art" />
    </motion.div>
  );
}
