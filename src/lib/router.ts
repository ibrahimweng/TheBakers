// Each screen has its own address (#/cover, #/quote…), so the browser's Back button walks the journey.

import { useSyncExternalStore } from 'react';
import { validate, unpriceable } from './data';
import { current, type State } from './store';

export const QUESTIONS = [
  { id: 'activity', section: 'Your business', title: 'What does your business do?' },
  { id: 'details', section: 'Your business', title: 'Tell us about the business' },
  { id: 'cover', section: 'Your cover', title: 'Choose your cover' },
  { id: 'premises', section: 'Premises and people', title: 'Your premises and team' },
  { id: 'history', section: 'Claims and start date', title: 'Claims and start date' },
  { id: 'check', section: 'Check and submit', title: 'Check your answers' },
] as const;
export type StepId = (typeof QUESTIONS)[number]['id'];
export type Route = StepId | 'quote' | 'review' | 'checkout' | 'done';

const ROUTES: Route[] = ['activity', 'details', 'cover', 'premises', 'history', 'check', 'quote', 'review', 'checkout', 'done'];

const parse = () => {
  const h = location.hash.replace(/^#\/?/, '');
  const [name, q] = h.split('?');
  const route = (ROUTES as string[]).includes(name) ? (name as Route) : null;
  return { route, fromCheck: new URLSearchParams(q ?? '').get('from') === 'check' };
};

let snap = parse();
const subs = new Set<() => void>();
window.addEventListener('hashchange', () => { snap = parse(); subs.forEach((f) => f()); });

export const useHash = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => snap);

export function go(route: Route, opts: { replace?: boolean; fromCheck?: boolean } = {}) {
  const hash = `#/${route}${opts.fromCheck ? '?from=check' : ''}`;
  if (location.hash === hash) return;
  if (opts.replace) history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
  snap = parse();
  subs.forEach((f) => f());
}

/** The first question step that isn't finished yet. */
export function nextUnfinished(s: State): StepId {
  for (const q of QUESTIONS) {
    if (q.id === 'check') return 'check';
    if (!s.done.includes(q.id) || Object.keys(validate(q.id, s.answers)).length) return q.id;
  }
  return 'check';
}

/** Where a route may go right now. Screens further ahead than the customer has reached send them back to the right place. */
export function allowed(want: Route | null, s: State): Route {
  if (s.policy) return 'done';
  const q = current(s);
  if (q) {
    // Once quoted, answers are corrected in context on the quote, not by walking the questions again.
    if (want === 'review') return s.stale || s.recalc === 'running' ? 'quote' : 'review';
    if (want === 'checkout') return s.acceptedId === s.currentId && !s.stale ? 'checkout' : s.stale ? 'quote' : 'review';
    return 'quote';
  }
  if (s.gen === 'running') return 'quote';
  const next = nextUnfinished(s);
  const submitted = next === 'check' && s.done.includes('check') && !unpriceable(s.answers).length;
  if (!want || want === 'quote' || want === 'review' || want === 'checkout' || want === 'done') return submitted ? 'quote' : next;
  const order = QUESTIONS.map((x) => x.id as string);
  return order.indexOf(want) <= order.indexOf(next) ? want : next;
}
