// Steps 06 to 09: make the quote, show the price and cover, let the owner correct an answer, and reprice.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Circle, Loader2, Pencil, RotateCcw, X } from 'lucide-react';
import { ACTIVITIES, COVER, PREMISES, TODAY, gbp, labelOf, longDate, money, unpriceable, validate, type Errors } from '../lib/data';
import { go } from '../lib/router';
import { GEN_STAGES, applyEdit, current, employeesOf, generate, previous, recalculate, useStore, type Answers } from '../lib/store';
import { Btn, Choices, Field, Notice, Pill, Rows, EASE_OUT, soft } from '../components/ui';
import { Screen } from '../components/Screen';
import { CoverFacts } from './Questions';
import { Oven, RollingPrice } from '../components/Flair';
import { Bakery } from '../components/Bakery';
import { sfx } from '../lib/sound';

/* ---------- 06: making the quote ---------- */

function Generating() {
  const s = useStore();
  // Back after a reload: the application was submitted, so carry on making the same quote.
  useEffect(() => { if (s.gen === 'idle' && !current(s)) void generate(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.stage > 0 && s.gen === 'running') sfx.step(); }, [s.stage, s.gen]);
  if (s.gen === 'failed') {
    return (
      <Screen title="We couldn’t make your quote">
        <Notice
          tone="bad"
          title="Something went wrong while pricing your cover"
          action={
            <div className="notice-buttons">
              <Btn kind="primary" onClick={() => void generate()}><RotateCcw size={16} aria-hidden /> Try again</Btn>
              <Btn kind="quiet" onClick={() => go('check')}>Back to your answers</Btn>
            </div>
          }
        >
          Your answers are saved, so you don’t need to enter anything again. Trying again won’t create a second quote.
        </Notice>
      </Screen>
    );
  }
  return (
    <Screen title="Making your quote" lede="This takes a few seconds. Your answers are saved.">
      <div className="gen-wrap">
      <Oven stage={s.stage} total={GEN_STAGES.length} />
      <ol className="gen-list" aria-live="polite">
        {GEN_STAGES.map((label, i) => {
          const state = i < s.stage ? 'done' : i === s.stage ? 'now' : 'wait';
          return (
            <motion.li key={label} className={`gen-item is-${state}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...soft, delay: i * 0.06 }}>
              <span className="gen-icon" aria-hidden>
                {state === 'done' ? <Check size={15} /> : state === 'now' ? <Loader2 size={15} className="spin" /> : <Circle size={10} />}
              </span>
              <span>{label}</span>
              <span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', in progress' : ', waiting'}</span>
            </motion.li>
          );
        })}
      </ol>
      </div>
    </Screen>
  );
}

/* ---------- 07 and 09: the price and the cover ---------- */

function PriceCard({ onEdit }: { onEdit: () => void }) {
  const s = useStore();
  const q = current(s)!;
  const prev = previous(s);
  const running = s.recalc === 'running';
  const out = s.stale;
  const blocked = out || running;
  // A soft double tap when a corrected price lands.
  const landed = useRef(q.monthly);
  useEffect(() => { if (landed.current !== q.monthly) { landed.current = q.monthly; sfx.update(); } }, [q.monthly]);
  return (
    <section className={`price-card ${out ? 'is-out' : ''}`} aria-labelledby="price-h">
      <div className="price-top">
        <h2 id="price-h" className="price-label">Your price</h2>
        {out ? (
          <Pill tone="warn">{running ? <Loader2 size={13} className="spin" aria-hidden /> : <X size={13} aria-hidden />} Out of date{!running && ` · based on ${q.employees} employees`}</Pill>
        ) : prev ? (
          <Pill tone="solar"><Check size={13} aria-hidden /> Updated</Pill>
        ) : null}
      </div>
      <div aria-live="polite" aria-busy={running || undefined}>
      <div className="price-line">
        <span className="price">{out ? <s>{gbp(q.monthly)}</s> : <RollingPrice text={gbp(q.monthly)} />}</span>
        <span className="per">a month</span>
        {prev && !out && <span className="was">was <s>{gbp(prev.monthly)}</s></span>}
        {prev && !out && q.monthly !== prev.monthly && (
          <motion.span key={q.id} className="delta" initial={{ opacity: 0, scale: 0.5, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 460, damping: 18, delay: 0.95 }}>
            {q.monthly > prev.monthly ? '+' : '−'}{gbp(Math.abs(q.monthly - prev.monthly))}<span className="sr-only"> a month</span>
          </motion.span>
        )}
      </div>
      {running ? (
        <p className="price-sub"><Loader2 size={14} className="spin" aria-hidden /> Updating your price for {employeesOf(s.answers)} employees…</p>
      ) : (
        <p className="price-sub">12 monthly payments, {gbp(q.monthly * 12)} in total. No extra fees.</p>
      )}
      {running && <div className="bar"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.7, ease: [0.4, 0, 0.2, 1] }} /></div>}
      </div>
      <div className="price-cta">
        <Btn kind="solar" className="grow" disabled={blocked} onClick={() => go('review')}>
          Continue to review and buy <ArrowRight size={16} aria-hidden />
        </Btn>
        <Btn kind="ghost" className="one-col-only" data-edit-trigger onClick={onEdit}><Pencil size={15} aria-hidden /> Edit answers</Btn>
      </div>
      {blocked && <p className="price-note">{running ? 'You can continue once your updated price is ready.' : 'You can continue once your price is up to date.'}</p>}
      <p className="price-ref">Quote {q.id} · version {q.version}</p>
    </section>
  );
}

function WhyChanged() {
  const s = useStore();
  const q = current(s);
  const p = previous(s);
  if (!q || !p || s.stale) return null;
  const diff = q.monthly - p.monthly;
  return (
    <motion.section className="card why" aria-labelledby="why-h" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={soft}>
      <h2 id="why-h">Why your price changed</h2>
      <p>
        It went {diff > 0 ? 'up' : 'down'} by <b>{gbp(Math.abs(diff))} a month</b> because you corrected the number of people in the business. Your cover hasn’t changed.
      </p>
      <table className="compare">
        <caption className="sr-only">Your previous quote compared with your updated quote</caption>
        <thead><tr><th scope="col"><span className="sr-only">Detail</span></th><th scope="col">Before</th><th scope="col">Now</th></tr></thead>
        <tbody>
          <tr><th scope="row">Employees</th><td>{p.employees}</td><td><b>{q.employees}</b></td></tr>
          <tr><th scope="row">Monthly price</th><td>{gbp(p.monthly)}</td><td><b>{gbp(q.monthly)}</b></td></tr>
          <tr><th scope="row">Cover</th><td colSpan={2}><Check size={14} aria-hidden /> No change</td></tr>
        </tbody>
      </table>
    </motion.section>
  );
}

export function CoverSummary({ title = 'What you’re covered for' }: { title?: string }) {
  const { answers: a } = useStore();
  return (
    <section className="card" aria-labelledby="cov-h">
      <h2 id="cov-h">{title}</h2>
      <div className="cover-sum">
        <div>
          <h3>Public liability</h3>
          <p className="big">Up to {gbp(COVER.liability)}</p>
          <p className="muted">For each claim, if a customer or member of the public is hurt, or their property is damaged, because of your business.</p>
          <CoverFacts which="liability" summary />
        </div>
        <div>
          <h3>Business equipment</h3>
          <p className="big">{gbp(money(a.equipmentAmount))} of cover</p>
          <p className="muted">If your equipment is damaged, breaks down after an accident, or is stolen.</p>
          <CoverFacts which="equipment" summary />
        </div>
      </div>
    </section>
  );
}

/* ---------- 08: correct the answers, in context ---------- */

type Item = { key: keyof Answers; label: string; show: (a: Answers) => string; kind: 'text' | 'money' | 'number' | 'date' | 'activity' | 'premises' | 'claims'; step: string; hint?: string };
const ITEMS: Item[] = [
  { key: 'employees', label: 'Employees', show: (a) => a.employees.trim(), kind: 'number', step: 'premises', hint: 'Count everyone, full or part time, including you.' },
  { key: 'businessName', label: 'Business name', show: (a) => a.businessName, kind: 'text', step: 'details' },
  { key: 'activity', label: 'Activity', show: (a) => labelOf(ACTIVITIES, a.activity), kind: 'activity', step: 'activity' },
  { key: 'addressLine', label: 'Address line 1', show: (a) => a.addressLine, kind: 'text', step: 'details' },
  { key: 'city', label: 'Town or city', show: (a) => a.city, kind: 'text', step: 'details' },
  { key: 'postcode', label: 'Postcode', show: (a) => a.postcode, kind: 'text', step: 'details' },
  { key: 'premises', label: 'Premises', show: (a) => labelOf(PREMISES, a.premises), kind: 'premises', step: 'premises' },
  { key: 'turnover', label: 'Annual turnover', show: (a) => gbp(money(a.turnover)), kind: 'money', step: 'premises' },
  { key: 'tradingSince', label: 'Trading since', show: (a) => a.tradingSince, kind: 'text', step: 'details' },
  { key: 'claims', label: 'Previous claims', show: (a) => (a.claims === 'none' ? 'None' : 'Yes'), kind: 'claims', step: 'history' },
  { key: 'startDate', label: 'Cover starts', show: (a) => (a.startDate ? longDate(a.startDate) : ''), kind: 'date', step: 'history' },
  { key: 'contactName', label: 'Contact', show: (a) => a.contactName, kind: 'text', step: 'details' },
  { key: 'email', label: 'Email', show: (a) => a.email, kind: 'text', step: 'details' },
];

export function EditSheet({ onClose }: { onClose: () => void }) {
  const saved = useStore().answers;
  const [draft, setDraft] = useState<Answers>(saved);
  const [open, setOpen] = useState<Set<keyof Answers>>(() => new Set(['employees']));
  const [tried, setTried] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
    document.documentElement.classList.add('lock');
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { document.documentElement.classList.remove('lock'); window.removeEventListener('keydown', key); };
  }, [onClose]);

  const errs: Errors = Object.assign({}, ...['activity', 'details', 'premises', 'history'].map((st) => validate(st, draft)));
  const changed = ITEMS.filter((it) => draft[it.key] !== saved[it.key]);
  const issues = Object.keys(errs).length ? [] : unpriceable(draft);
  const save = () => {
    if (Object.keys(errs).length) {
      setTried(true);
      setOpen((o) => new Set([...o, ...(Object.keys(errs) as (keyof Answers)[])]));
      setTimeout(() => document.querySelector<HTMLElement>('.sheet [aria-invalid="true"]')?.focus(), 40);
      return;
    }
    if (issues.length) { setTried(true); return; }
    if (!changed.length) { onClose(); return; }
    onClose();
    void applyEdit(draft);
  };
  const put = (k: keyof Answers, v: string) => setDraft((d) => ({ ...d, [k]: v }));
  const err = (k: keyof Answers) => (tried ? errs[k] : undefined);

  const editor = (it: Item) => {
    const v = String(draft[it.key]);
    if (it.kind === 'activity') return <Choices name="e-activity" legend={it.label} options={ACTIVITIES} value={v} error={err('activity')} onChange={(x) => put('activity', x)} />;
    if (it.kind === 'premises') return <Choices name="e-premises" legend={it.label} options={PREMISES} value={v} error={err('premises')} onChange={(x) => put('premises', x)} />;
    if (it.kind === 'claims') return <Choices name="e-claims" legend={it.label} options={[{ id: 'none', label: 'No, never' }, { id: 'some', label: 'Yes' }]} value={v} error={err('claims')} onChange={(x) => put('claims', x)} />;
    return (
      <Field
        id={`e-${it.key}`}
        label={it.label}
        hint={it.hint}
        value={v}
        error={err(it.key)}
        type={it.kind === 'date' ? 'date' : 'text'}
        min={it.kind === 'date' ? TODAY : undefined}
        inputMode={it.kind === 'money' || it.kind === 'number' ? 'numeric' : undefined}
        prefix={it.kind === 'money' ? '£' : undefined}
        width={it.kind === 'number' ? 'short' : 'full'}
        onChange={(x) => put(it.key, it.key === 'postcode' ? x.toUpperCase() : x)}
      />
    );
  };

  return createPortal(
    <>
      <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={soft} onClick={onClose} />
      <motion.div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.45, ease: EASE_OUT }}>
        <div className="sheet-head">
          <div>
            <h2 id="sheet-h" ref={title} tabIndex={-1}>Edit your answers</h2>
            <p className="muted">Change what’s wrong. Nothing changes until you save, and we’ll update your price.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cancel and close"><X size={17} /></button>
        </div>
        <div className="sheet-body">
          <ul className="edit-list">
            {ITEMS.map((it) => (
              <li key={it.key} className={`edit-row ${open.has(it.key) ? 'is-open' : ''} ${draft[it.key] !== saved[it.key] ? 'is-changed' : ''}`}>
                {open.has(it.key) ? (
                  <div className="edit-field">{editor(it)}</div>
                ) : (
                  <div className="edit-read">
                    <span className="edit-k">{it.label}</span>
                    <span className="edit-v">{it.show(draft)}</span>
                    <button type="button" className="link" onClick={() => setOpen((o) => new Set([...o, it.key]))}>Change<span className="sr-only"> {it.label.toLowerCase()}</span></button>
                  </div>
                )}
                {draft[it.key] !== saved[it.key] && <span className="changed-tag">Changed from {it.show(saved) || 'blank'}</span>}
              </li>
            ))}
          </ul>
          <p className="fine">Your cover stays the same: public liability up to {gbp(COVER.liability)}, and {gbp(money(saved.equipmentAmount))} of equipment cover with a {gbp(COVER.excess)} excess.</p>
        </div>
        <div className="sheet-foot">
          {issues.length > 0 && tried && <Notice tone="warn" title="We can’t price this change in the demo">{issues.map((x) => <p key={x.text}>{x.text}</p>)}</Notice>}
          <div className="actions">
            <Btn kind="quiet" onClick={onClose}>Cancel</Btn>
            <Btn kind="primary" className="grow" onClick={save}>{changed.length ? `Save ${changed.length === 1 ? 'change' : `${changed.length} changes`} and update price` : 'Save'}</Btn>
          </div>
        </div>
      </motion.div>
    </>,
    document.body,
  );
}

function YourAnswers({ onEdit }: { onEdit: () => void }) {
  const { answers: a } = useStore();
  return (
    <section className="card answers-card" aria-labelledby="ans-h">
      <div className="art-panel"><Bakery /></div>
      <div className="summary-head">
        <h2 id="ans-h">Based on your answers</h2>
      </div>
      <Rows rows={[
        ['Business', a.businessName],
        ['Activity', labelOf(ACTIVITIES, a.activity)],
        ['Premises', labelOf(PREMISES, a.premises)],
        ['Turnover', gbp(money(a.turnover))],
        ['Employees', <b key="e">{a.employees.trim()}</b>],
        ['Previous claims', a.claims === 'none' ? 'None' : 'Yes'],
        ['Cover starts', longDate(a.startDate || TODAY)],
      ]} />
      <Btn kind="quiet" className="full two-col-only" onClick={onEdit} data-edit-trigger><Pencil size={15} aria-hidden /> Edit answers</Btn>
    </section>
  );
}

export function QuoteScreen({ editOnOpen = false }: { editOnOpen?: boolean }) {
  const s = useStore();
  const q = current(s);
  const [edit, setEdit] = useState(editOnOpen);
  const close = () => { setEdit(false); setTimeout(focusEditTrigger, 30); };
  if (!q) return <Generating />;
  return (
    <Screen kicker="Willow Bakery" title={s.stale ? 'Your quote needs updating' : previous(s) ? 'Your updated quote' : 'Your quote is ready'} wide>
      <Steps at={0} />
      <div className="quote-grid">
        <div className="quote-main">
          {s.recalc === 'failed' && (
            <Notice
              tone="bad"
              title="We couldn’t update your price"
              action={<Btn kind="primary" onClick={() => void recalculate()}><RotateCcw size={16} aria-hidden /> Try again</Btn>}
            >
              Your change to {employeesOf(s.answers)} employees is saved. The {gbp(q.monthly)} price was based on {q.employees} employees, so it’s out of date and you can’t buy it yet.
            </Notice>
          )}
          <PriceCard onEdit={() => setEdit(true)} />
          <WhyChanged />
          <CoverSummary />
        </div>
        <aside className="quote-side">
          <YourAnswers onEdit={() => setEdit(true)} />
        </aside>
      </div>
      <AnimatePresence>{edit && <EditSheet onClose={close} />}</AnimatePresence>
    </Screen>
  );
}

/** Where the customer is after the quote: Quote, Review, Pay, Done. */
export function Steps({ at }: { at: number }) {
  const names = ['Quote', 'Review and accept', 'Pay', 'Covered'];
  return (
    <ol className="steps" aria-label="Buying steps">
      {names.map((n, i) => (
        <li key={n} className={i < at ? 'is-done' : i === at ? 'is-now' : ''} aria-current={i === at ? 'step' : undefined}>
          <span className="steps-dot" aria-hidden>{i < at ? <Check size={12} /> : i + 1}</span>
          <span>{n}</span>
          <span className="sr-only">{i < at ? ', done' : i === at ? ', current step' : ''}</span>
        </li>
      ))}
    </ol>
  );
}

/** Return focus to whichever Edit answers button is showing at this screen size. */
export const focusEditTrigger = () =>
  [...document.querySelectorAll<HTMLElement>('[data-edit-trigger]')].find((el) => el.offsetParent !== null)?.focus();

export const BackLink = ({ to, label }: { to: () => void; label: string }) => (
  <button type="button" className="back-link" onClick={to}><ArrowLeft size={15} aria-hidden /> {label}</button>
);
