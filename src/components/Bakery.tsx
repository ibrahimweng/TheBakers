// Willow Bakery, drawn as you answer. Before the first answer it's a faint dashed outline.
// Choosing the activity draws the shop and fills its window; the name goes on the sign; ticking
// equipment cover puts an oven and a mixer inside; each employee is a little baker out front
// (two, then four after the correction); a shield appears with the quote and fills in once the policy is bought, and the
// door sign turns to OPEN. Purely decorative: every fact it shows is also written on the page.

import { createContext, useContext } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { current, useStore } from '../lib/store';
import { EASE, EASE_OUT } from './ui';

const draw = (on: boolean, delay = 0) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: on ? 1 : 0, opacity: on ? 1 : 0 },
  transition: { pathLength: { duration: 1.1, ease: EASE, delay }, opacity: { duration: 0.2, delay } },
});
const pop = (delay = 0) => ({
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0, opacity: 0, transition: { duration: 0.22, ease: EASE } },
  transition: { type: 'spring' as const, stiffness: 420, damping: 22, delay },
  style: { transformBox: 'fill-box' as const, originX: 0.5, originY: 1 },
});

const MAX_BAKERS = 5;

/** On the receipt the drawing is printed, so it appears already drawn. */
const Still = createContext(false);
const st = <T extends object>(still: boolean, o: T) => (still ? { ...o, initial: false as const } : o);

export function Bakery({ theme = 'light', lit = false, still = false, className = '' }: { theme?: 'light' | 'dark' | 'print'; lit?: boolean; still?: boolean; className?: string }) {
  const s = useStore();
  const a = s.answers;
  const built = !!a.activity;
  const name = a.businessName.trim().toUpperCase();
  const est = /^\d{4}$/.test(a.tradingSince.trim()) ? a.tradingSince.trim() : '';
  const count = Number(a.employees.trim());
  const staff = Number.isInteger(count) && count > 0 && count <= 250 ? count : 0;
  const shown = Math.min(staff, staff > MAX_BAKERS ? MAX_BAKERS - 1 : MAX_BAKERS);
  const shield = s.policy ? 'covered' : current(s) ? 'quoted' : 'none';
  const roof = a.premises === 'home';
  const wheels = a.premises === 'mobile' || a.activity === 'market';
  // Size the sign text so a long business name still fits on the board.
  const fs = name ? Math.max(6, Math.min(10.5, (136 / name.length - 1.2) / 0.6)) : 10;

  return (
    <Still.Provider value={still}>
    <svg className={`bk bk-${theme} ${lit ? 'is-lit' : ''} ${className}`} viewBox="10 0 240 196" aria-hidden focusable="false">
      {/* the plan: always there, faint */}
      <g className="bk-plan">
        <path d="M34 182 V34 a6 6 0 0 1 6 -6 H220 a6 6 0 0 1 6 6 V182" />
        <rect x="46" y="102" width="104" height="40" rx="5" />
        <rect x="166" y="102" width="42" height="80" rx="4" />
      </g>
      <line className="bk-ground" x1="8" y1="182" x2="252" y2="182" />

      {/* the shop */}
      <AnimatePresence>{roof && built && <motion.path key="roof" className="bk-line bk-paper" d="M26 36 L130 6 L234 36 Z" {...st(still, pop())} />}</AnimatePresence>
      <motion.path className="bk-line bk-paper-fill" d="M34 182 V34 a6 6 0 0 1 6 -6 H220 a6 6 0 0 1 6 6 V182" {...st(still, draw(built))} />
      <motion.line className="bk-line" x1="34" y1="76" x2="226" y2="76" {...st(still, draw(built, 0.25))} />

      {/* the sign */}
      <motion.rect className="bk-sign" x="56" y="38" width="148" height="24" rx="6" initial={still ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: built ? 1 : 0, scale: built ? 1 : 0.9 }} transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.35 }} style={{ transformBox: 'fill-box', originX: 0.5, originY: 0.5 }} />
      <AnimatePresence mode="wait">
        {built && name && (
          <motion.text key={name} className="bk-sign-text" x="130" y="50" dominantBaseline="central" textAnchor="middle" style={{ fontSize: fs }} initial={still ? false : { opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -3 }} transition={{ duration: 0.35, ease: EASE_OUT }}>
            {name}
          </motion.text>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {built && est && <motion.text key={est} className="bk-est" x="130" y="70" textAnchor="middle" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>EST. {est}</motion.text>}
      </AnimatePresence>

      {/* the awning: stripes drop in one after another */}
      {built && (
        <g>
          <motion.rect className="bk-ink" x="38" y="78" width="184" height="4" rx="2" initial={still ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.5 }} style={{ transformBox: 'fill-box', originX: 0.5 }} />
          {Array.from({ length: 10 }, (_, i) => {
            const x = 40 + i * 18;
            return (
              <motion.path
                key={i}
                className={`bk-line ${i % 2 ? 'bk-paper' : 'bk-solar'}`}
                d={`M${x} 82 H${x + 18} V92 a9 9 0 0 1 -18 0 Z`}
                initial={still ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: 0.45, ease: EASE_OUT, delay: 0.6 + i * 0.04 }}
                style={{ transformBox: 'fill-box', originY: 0 }}
              />
            );
          })}
        </g>
      )}

      {/* the window and door */}
      <motion.rect className="bk-line bk-glass" x="46" y="102" width="104" height="40" rx="5" {...st(still, draw(built, 0.4))} />
      <motion.line className="bk-line thin" x1="50" y1="132" x2="146" y2="132" {...st(still, draw(built, 0.7))} />
      <motion.rect className="bk-line bk-paper-fill" x="166" y="102" width="42" height="80" rx="4" {...st(still, draw(built, 0.5))} />
      <motion.rect className="bk-line bk-glass thin" x="173" y="109" width="28" height="26" rx="3" {...st(still, draw(built, 0.8))} />
      {built && <motion.circle className="bk-ink" cx="174" cy="150" r="2.2" initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} />}
      <AnimatePresence>
        {s.policy && (
          <motion.g key="open" {...st(still, pop(0.9))}>
            <rect className="bk-solar" x="176" y="116" width="22" height="10" rx="2" />
            <text className="bk-open" x="187" y="121.4" dominantBaseline="central" textAnchor="middle">OPEN</text>
          </motion.g>
        )}
      </AnimatePresence>

      {/* equipment cover: an oven and a stand mixer at the back of the window */}
      <AnimatePresence>
        {built && a.coverEquipment && (
          <motion.g key="oven" {...st(still, pop(0.1))}>
            <rect className="bk-line thin bk-paper" x="114" y="106" width="30" height="26" rx="3" />
            <rect className="bk-oven-glow" x="118" y="114" width="22" height="13" rx="2" />
            <circle className="bk-ink" cx="120" cy="110" r="1.5" />
            <circle className="bk-ink" cx="125" cy="110" r="1.5" />
          </motion.g>
        )}
        {built && a.coverEquipment && (
          <motion.g key="mixer" {...st(still, pop(0.2))}>
            <rect className="bk-ink" x="53" y="128.5" width="21" height="3.5" rx="1.5" />
            <rect className="bk-ink" x="68.5" y="108" width="4" height="21" rx="1.5" />
            <rect className="bk-ink" x="54" y="105" width="20" height="8" rx="4" />
            <line className="bk-line thin" x1="61" y1="113" x2="61" y2="118" />
            <path className="bk-line thin bk-paper" d="M55.5 118 H67 L65.4 128 H57.2 Z" />
          </motion.g>
        )}
      </AnimatePresence>

      {/* what's in the window depends on the activity */}
      <AnimatePresence mode="wait">{built && <Display key={a.activity} kind={a.activity} />}</AnimatePresence>

      {/* the people: one little baker per employee */}
      <AnimatePresence>
        {Array.from({ length: shown }, (_, i) => <Baker key={i} cx={58 + i * 24} delay={i * 0.08} />)}
        {staff > shown && (
          <motion.g key={`more-${staff}`} {...st(still, pop(0.3))}>
            <rect className="bk-ink" x={58 + shown * 24 - 11} y="167" width="22" height="13" rx="6.5" />
            <text className="bk-more" x={58 + shown * 24} y="173.9" dominantBaseline="central" textAnchor="middle">+{staff - shown}</text>
          </motion.g>
        )}
      </AnimatePresence>

      {/* a stall or van gets wheels */}
      <AnimatePresence>
        {built && wheels && [78, 182].map((x) => (
          <motion.g key={`w${x}`} {...st(still, pop(0.2))}>
            <circle className="bk-ink" cx={x} cy="182" r="10" />
            <circle className="bk-paper" cx={x} cy="182" r="3.5" />
          </motion.g>
        ))}
      </AnimatePresence>

      {/* the shield: outlined with a quote, solar once bought */}
      <AnimatePresence>
        {shield !== 'none' && (
          <motion.g key="shield" {...st(still, pop(0.15))}>
            <path className={`bk-shield is-${shield}`} d="M222 12 l13 5 v10 c0 9 -6 15 -13 18 c-7 -3 -13 -9 -13 -18 v-10 Z" />
            {shield === 'covered' && (
              <motion.path className="bk-shield-tick" d="M216.5 28.5 l4 4 l7.5 -8.5" initial={still ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, ease: EASE, delay: 1.1 }} />
            )}
          </motion.g>
        )}
      </AnimatePresence>
    </svg>
    </Still.Provider>
  );
}

function Baker({ cx, delay }: { cx: number; delay: number }) {
  const still = useContext(Still);
  return (
    <motion.g {...st(still, pop(delay))}>
      <path className="bk-line thin bk-paper" d={`M${cx - 8} 182 V169 a8 8 0 0 1 16 0 V182`} />
      <rect className="bk-solar" x={cx - 4} y="170" width="8" height="9" rx="1.5" />
      <circle className="bk-line thin bk-paper" cx={cx} cy="155.5" r="5.5" />
      <path className="bk-line thin bk-paper" d={`M${cx - 5} 149 V146 a4 4 0 0 1 1 -7.6 a4.8 4.8 0 0 1 8 0 a4 4 0 0 1 1 7.6 V149 Z`} />
    </motion.g>
  );
}

/** The window display: loaves and a croissant, coffee and cake, a covered dish, or a crate of bread. */
function Display({ kind }: { kind: string }) {
  const still = useContext(Still);
  return (
    <motion.g {...st(still, pop(0.15))}>
      {kind === 'bakery' && (
        <>
          <path className="bk-line thin bk-paper" d="M78 132 C78 118 100 118 100 132 Z" />
          <path className="bk-line thin" d="M84 124 l3 -3 M89 124 l3 -3 M94 124 l3 -3" />
          <path className="bk-line thin bk-solar" d="M101 131.5 Q106.5 119 112 131.5 Q106.5 127 101 131.5 Z" />
        </>
      )}
      {kind === 'cafe' && (
        <>
          <path className="bk-line thin bk-paper" d="M80 120 H93 V126 a5 5 0 0 1 -5 5 H85 a5 5 0 0 1 -5 -5 Z" />
          <path className="bk-line thin" d="M93 122 a3 3 0 0 1 0 6" />
          <path className="bk-line thin bk-steam" d="M84 116 q-2 -3 0 -6 M89 116 q-2 -3 0 -6" />
          <path className="bk-line thin bk-solar" d="M98 131.5 L112 131.5 L112 122 Z" />
        </>
      )}
      {kind === 'caterer' && (
        <>
          <path className="bk-line thin bk-paper" d="M80 130 a15 12 0 0 1 30 0 Z" />
          <circle className="bk-ink" cx="95" cy="116.5" r="2" />
          <line className="bk-line" x1="77" y1="131.5" x2="113" y2="131.5" />
        </>
      )}
      {kind === 'market' && (
        <>
          <path className="bk-line thin bk-solar" d="M82 123 C82 115 92 115 92 123 Z M94 123 C94 116 104 116 104 123 Z" />
          <rect className="bk-line thin bk-paper" x="78" y="122" width="32" height="10" rx="1.5" />
          <path className="bk-line thin" d="M78 127 H110 M88 122 V132 M100 122 V132" />
        </>
      )}
    </motion.g>
  );
}
