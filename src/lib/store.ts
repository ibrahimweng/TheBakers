// Everything the customer enters and every outcome, in one store saved to this browser.
// No sign-in: closing the tab and coming back picks up the same draft, quote or policy.

import { useSyncExternalStore } from 'react';
import { PRICES, TODAY } from './data';

export type Answers = {
  activity: string;
  businessName: string;
  addressLine: string;
  city: string;
  postcode: string;
  tradingSince: string;
  contactName: string;
  email: string;
  coverLiability: boolean;
  coverEquipment: boolean;
  equipmentAmount: string;
  premises: string;
  turnover: string;
  employees: string;
  claims: '' | 'none' | 'some';
  startDate: string;
};

export const EMPTY: Answers = {
  activity: '', businessName: '', addressLine: '', city: '', postcode: '', tradingSince: '',
  contactName: '', email: '', coverLiability: false, coverEquipment: false, equipmentAmount: '',
  premises: '', turnover: '', employees: '', claims: '', startDate: '',
};

export type Quote = { id: string; version: number; appId: string; employees: number; monthly: number; createdAt: number };
export type Policy = { ref: string; quoteId: string; start: string; end: string; employees: number; monthly: number; total: number; createdAt: number };
export type Receipt = { ref: string; amount: number; paidOn: string; card: string; attemptId: string };

type Status = 'idle' | 'running' | 'failed';
export type State = {
  answers: Answers;
  /** Steps the customer has finished with Continue. */
  done: string[];
  /** One id per application, so a retry or a double click never makes a second quote. */
  appId: string | null;
  gen: Status;
  quotes: Quote[];
  currentId: string | null;
  previousId: string | null;
  recalc: Status;
  /** The saved answers changed but the price hasn't caught up yet. */
  stale: boolean;
  acceptedId: string | null;
  /** The customer had accepted, then an edit changed the quote. */
  acceptanceLost: boolean;
  pay: { status: 'idle' | 'processing' | 'failed' | 'paid'; error: string | null; attempts: number };
  policy: Policy | null;
  receipt: Receipt | null;
  demo: { failQuote: boolean; failRecalc: boolean };
  savedAt: number | null;
  resumed: boolean;
  /** Which step of quote generation is showing. */
  stage: number;
};

const KEY = 'kept.willow.v1';
const fresh = (): State => ({
  answers: { ...EMPTY }, done: [], appId: null, gen: 'idle', quotes: [], currentId: null, previousId: null,
  recalc: 'idle', stale: false, acceptedId: null, acceptanceLost: false,
  pay: { status: 'idle', error: null, attempts: 0 }, policy: null, receipt: null,
  demo: { failQuote: false, failRecalc: false }, savedAt: null, resumed: false, stage: 0,
});

function load(): State {
  try {
    // Open the link with ?reset to start a clean demo.
    if (new URLSearchParams(location.search).has('reset')) {
      localStorage.removeItem(KEY);
      history.replaceState(null, '', location.pathname + location.hash);
    }
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const s = { ...fresh(), ...JSON.parse(raw) } as State;
    s.answers = { ...EMPTY, ...s.answers };
    // Anything that was mid-flight when the tab closed is settled safely.
    if (s.gen === 'running') s.gen = 'idle';
    if (s.recalc === 'running') s.recalc = 'failed';
    if (s.pay.status === 'processing') s.pay = { ...s.pay, status: 'failed', error: 'Your last payment didn’t finish, so no money was taken. You can try again.' };
    s.resumed = s.done.length > 0 || !!s.answers.activity;
    return s;
  } catch {
    return fresh();
  }
}

let state = load();
const subs = new Set<() => void>();
const persist = () => {
  try {
    const { resumed: _r, stage: _s, ...keep } = state;
    localStorage.setItem(KEY, JSON.stringify(keep));
  } catch { /* private mode: the session still works */ }
};
const set = (patch: Partial<State>, save = true) => {
  state = { ...state, ...patch, ...(save ? { savedAt: Date.now() } : {}) };
  if (save) persist();
  subs.forEach((f) => f());
};

export const useStore = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
export const getState = () => state;
export const current = (s: State = state) => s.quotes.find((q) => q.id === s.currentId) ?? null;
export const previous = (s: State = state) => s.quotes.find((q) => q.id === s.previousId) ?? null;

export const setAnswers = (patch: Partial<Answers>) => set({ answers: { ...state.answers, ...patch } });
export const markDone = (step: string) => { if (!state.done.includes(step)) set({ done: [...state.done, step] }); };
export const setDemo = (patch: Partial<State['demo']>) => set({ demo: { ...state.demo, ...patch } });
export const dismissResumed = () => set({ resumed: false }, false);
export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  state = fresh();
  subs.forEach((f) => f());
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const quoteNo = (n: number) => `KQ-${String(4100 + n).padStart(4, '0')}`;
export const employeesOf = (a: Answers) => Number(a.employees.trim());

/* ---------- quote generation: steps 05 and 06 ---------- */

export const GEN_STAGES = ['Checking your answers', 'Pricing public liability', 'Pricing your equipment cover', 'Putting your quote together'];
let genRun = 0;

/** Submit the application. Safe to call twice: the same application never gets a second quote. */
export async function generate() {
  if (state.gen === 'running') return;
  if (current()) return; // already quoted
  const appId = state.appId ?? `APP-${Date.now().toString(36).toUpperCase()}`;
  set({ appId, gen: 'running', done: state.done.includes('check') ? state.done : [...state.done, 'check'] });
  const run = ++genRun;
  for (let i = 0; i < GEN_STAGES.length; i++) {
    set({ stage: i }, false);
    await wait(i === 0 ? 650 : 750);
    if (run !== genRun) return;
    if (i === 2 && state.demo.failQuote) {
      set({ gen: 'failed', demo: { ...state.demo, failQuote: false } });
      return;
    }
  }
  const employees = employeesOf(state.answers);
  const existing = state.quotes.find((q) => q.appId === appId);
  if (existing) { set({ gen: 'idle', currentId: existing.id }); return; }
  const q: Quote = { id: quoteNo(state.quotes.length + 1), version: 1, appId, employees, monthly: PRICES[employees], createdAt: Date.now() };
  set({ gen: 'idle', quotes: [...state.quotes, q], currentId: q.id, previousId: null });
}

/* ---------- correcting the answers: steps 08 and 09 ---------- */

/** Save the edited answers, then reprice. The old price is marked out of date until the new one is ready. */
export async function applyEdit(next: Answers) {
  const before = current();
  const changedRating = employeesOf(next) !== employeesOf(state.answers);
  const lostAcceptance = !!state.acceptedId;
  set({ answers: next, acceptedId: null, acceptanceLost: lostAcceptance || state.acceptanceLost });
  if (!changedRating && !state.stale) return;
  await recalculate(before);
}

export async function recalculate(before = current()) {
  if (state.recalc === 'running') return;
  set({ recalc: 'running', stale: true });
  await wait(1700);
  if (state.demo.failRecalc) {
    set({ recalc: 'failed', demo: { ...state.demo, failRecalc: false } });
    return;
  }
  const employees = employeesOf(state.answers);
  const monthly = PRICES[employees];
  if (before && before.employees === employees) {
    set({ recalc: 'idle', stale: false });
    return;
  }
  const version = (before?.version ?? 0) + 1;
  const q: Quote = { id: quoteNo(state.quotes.length + 1), version, appId: state.appId ?? 'APP', employees, monthly, createdAt: Date.now() };
  set({ recalc: 'idle', stale: false, quotes: [...state.quotes, q], currentId: q.id, previousId: before?.id ?? null });
}

/* ---------- accepting and paying: steps 10 to 12 ---------- */

export const accept = (on: boolean) => set({ acceptedId: on ? state.currentId : null, acceptanceLost: on ? false : state.acceptanceLost });

export const TEST_OK = '4242424242424242';
export const TEST_DECLINE = '4000000000000002';

/** Take the first monthly payment. One purchase only: a second click, a retry after success or a reload never charges twice. */
export async function pay(card: string) {
  if (state.pay.status === 'processing' || state.pay.status === 'paid' || state.policy) return;
  const q = current();
  if (!q || state.acceptedId !== q.id || state.stale) return;
  const attemptId = `PAY-${state.pay.attempts + 1}`;
  set({ pay: { status: 'processing', error: null, attempts: state.pay.attempts + 1 } });
  await wait(2200);
  if (card === TEST_DECLINE) {
    set({ pay: { ...state.pay, status: 'failed', error: 'The test card ending 0002 was declined. No money was taken.' } });
    return;
  }
  const start = state.answers.startDate || TODAY;
  const end = endOf(start);
  const policy: Policy = { ref: 'DEMO-WB-001', quoteId: q.id, start, end, employees: q.employees, monthly: q.monthly, total: q.monthly * 12, createdAt: Date.now() };
  const receipt: Receipt = { ref: 'DEMO-RCPT-0001', amount: q.monthly, paidOn: TODAY, card: card.slice(-4), attemptId };
  set({ pay: { ...state.pay, status: 'paid', error: null }, policy, receipt });
}

/** A year of cover ends the day before the same date next year. */
export function endOf(start: string) {
  const d = new Date(`${start}T12:00:00Z`);
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
