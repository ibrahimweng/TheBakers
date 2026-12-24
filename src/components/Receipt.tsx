// The covered page's receipt. It feeds out of a till slot, tears off along its zig-zag edge,
// lifts and lands on the page, and a PAID stamp goes on. On a laptop it then tilts a little with
// the pointer, like a slip of paper. The text is real text, read in order by screen readers; the
// slot, stamp, shadow and barcode are decorative. Still for reduced motion, flat when printed.

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, type AnimationPlaybackControls, type MotionValue } from 'motion/react';
import { EASE, EASE_OUT } from './ui';
import { sfx } from '../lib/sound';

/** Where the receipt rests once it has landed. */
const REST = { y: 18, rotate: -1.2 };

type Stamp = { o: MotionValue<number>; s: MotionValue<number>; r: MotionValue<number> };
const StampCtx = createContext<Stamp | null>(null);

const wait = (s: number) => new Promise<void>((r) => setTimeout(r, s * 1000));

export function ReceiptStage({ fresh, labelledBy, onLanded, children }: { fresh: boolean; labelledBy: string; onLanded?: () => void; children: ReactNode }) {
  const reduced = useReducedMotion();
  const [play] = useState(() => fresh && !reduced);
  const [phase, setPhase] = useState<'feed' | 'free' | 'rest'>(play ? 'feed' : 'rest');
  const paper = useRef<HTMLDivElement>(null);

  // The paper's own motion: feeding, the tug that tears it, the lift and the landing.
  const y = useMotionValue(play ? -4000 : REST.y);
  const rotate = useMotionValue(play ? 0 : REST.rotate);
  const rotateX = useMotionValue(0);
  const scale = useMotionValue(1);
  const slotO = useMotionValue(0);
  const slotY = useMotionValue(-6);
  const shadowO = useMotionValue(play ? 0 : 1);
  const shadowY = useMotionValue(0);
  const shadowS = useMotionValue(1);
  const stamp: Stamp = { o: useMotionValue(play ? 0 : 1), s: useMotionValue(1), r: useMotionValue(-11) };

  // The pointer tilt, only once it has landed and only with a mouse or trackpad.
  const tiltX = useSpring(0, { stiffness: 150, damping: 20 });
  const tiltY = useSpring(0, { stiffness: 150, damping: 20 });
  const shineX = useSpring(50, { stiffness: 150, damping: 22 });
  const shineY = useSpring(18, { stiffness: 150, damping: 22 });
  const shine = useMotionTemplate`radial-gradient(90% 60% at ${shineX}% ${shineY}%, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0) 60%)`;
  const [fine] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const canTilt = fine && !reduced && phase === 'rest';

  useLayoutEffect(() => {
    if (play && paper.current) y.set(-paper.current.offsetHeight - 6);
  }, [play, y]);

  useEffect(() => {
    if (!play) { onLanded?.(); return; }
    let dead = false;
    const running: AnimationPlaybackControls[] = [];
    const go = (mv: MotionValue<number>, to: number | number[], opts: object) => {
      const c = animate(mv, to, opts);
      running.push(c);
      return c;
    };
    (async () => {
      const h = paper.current?.offsetHeight ?? 640;
      y.set(-h - 6);
      await wait(0.05);
      if (dead) return;
      go(slotY, 0, { duration: 0.32, ease: EASE_OUT });
      await go(slotO, 1, { duration: 0.32, ease: EASE_OUT });
      if (dead) return;
      // Print: the paper feeds smoothly out of the slot.
      sfx.print(1.15);
      await go(y, 0, { duration: 1.2, ease: [0.42, 0.04, 0.3, 1] });
      await wait(0.08);
      if (dead) return;
      // Tear: a small tug against the blade, then it comes free.
      sfx.tear();
      go(y, -3, { duration: 0.12, ease: EASE });
      await go(rotate, 1.6, { duration: 0.12, ease: EASE });
      if (dead) return;
      setPhase('free');
      go(slotO, 0, { duration: 0.5, ease: EASE });
      go(slotY, -10, { duration: 0.5, ease: EASE });
      // Lift: it comes up off the page towards you, tipping back.
      const lift = { duration: 0.36, ease: EASE_OUT };
      go(scale, 1.045, lift);
      go(rotateX, 14, lift);
      go(rotate, -4, lift);
      go(shadowO, 0.5, lift);
      go(shadowY, 30, lift);
      go(shadowS, 0.9, lift);
      await go(y, 6, lift);
      if (dead) return;
      // Land: it settles flat, with one soft settle and no wobble.
      const land = { type: 'spring', stiffness: 300, damping: 30 };
      go(scale, 1, land);
      go(rotateX, 0, land);
      go(rotate, REST.rotate, land);
      go(y, REST.y, land);
      go(shadowO, 1, { duration: 0.32, ease: EASE });
      go(shadowY, 0, { duration: 0.32, ease: EASE });
      go(shadowS, 1, { duration: 0.32, ease: EASE });
      await wait(0.2);
      if (dead) return;
      sfx.land();
      setPhase('rest');
      onLanded?.();
      await wait(0.22);
      if (dead) return;
      // The stamp.
      sfx.stamp();
      go(stamp.o, 1, { duration: 0.1 });
      go(stamp.s, [1.9, 1], { duration: 0.3, ease: [0.3, 0, 0.15, 1] });
      go(stamp.r, [-26, -11], { duration: 0.3, ease: [0.3, 0, 0.15, 1] });
      await wait(0.4);
      if (!dead) sfx.covered();
    })();
    return () => { dead = true; running.forEach((c) => c.stop()); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canTilt) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    tiltY.set(px * 13);
    tiltX.set(-py * 9);
    shineX.set(50 + px * 100);
    shineY.set(40 + py * 90);
  };
  const leave = () => { tiltX.set(0); tiltY.set(0); shineX.set(50); shineY.set(18); };

  return (
    <section className={`rc is-${phase}`} aria-labelledby={labelledBy}>
      <motion.div className="rc-slot" aria-hidden style={{ opacity: slotO, y: slotY }}>
        <i className="rc-mouth" />
        <i className="rc-led" />
      </motion.div>
      <div className="rc-feed" onPointerMove={move} onPointerLeave={leave}>
        <motion.div className="rc-shadow" aria-hidden style={{ opacity: shadowO, y: shadowY, scale: shadowS, rotate }} />
        <motion.div className="rc-tilt" style={{ rotateX: tiltX, rotateY: tiltY, transformPerspective: 900 }}>
          <motion.div ref={paper} className="rc-paper" style={{ y, rotate, rotateX, scale, transformPerspective: 1100, originY: 0.25 }}>
            <div className="rc-sheet">
              <StampCtx.Provider value={stamp}>{children}</StampCtx.Provider>
              <motion.i className="rc-shine" aria-hidden style={{ background: shine }} />
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/** The PAID stamp, placed wherever it sits in the receipt. */
export function ReceiptStamp({ children }: { children: ReactNode }) {
  const c = useContext(StampCtx);
  if (!c) return null;
  return <motion.span className="rc-stamp" aria-hidden style={{ opacity: c.o, scale: c.s, rotate: c.r }}>{children}</motion.span>;
}

/** A decorative barcode made from the receipt reference. */
export function Barcode({ code }: { code: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; i < code.length * 3; i++) {
    const c = code.charCodeAt(i % code.length) * (i + 7);
    const w = 1 + (c % 3);
    if (i % 2 === 0) bars.push({ x, w });
    x += w + 1 + ((c >> 2) % 2);
  }
  return (
    <svg className="rc-barcode" viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" aria-hidden focusable="false">
      {bars.map((b, i) => <rect key={i} x={b.x} y="0" width={b.w} height="30" />)}
    </svg>
  );
}
