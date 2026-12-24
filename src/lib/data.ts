// Fixed facts for this demo: today's date, the two rating responses, the cover, and the answer choices.

import type { Answers } from './store';

/** The demo runs on a fictional today. */
export const TODAY = '2026-12-07';
/** The two supplied rating responses. No other employee counts are priced. */
export const PRICES: Record<number, number> = { 2: 65, 4: 82 };
export const COVER = { liability: 1_000_000, equipment: 15_000, excess: 250 };
export const POLICY_REF = 'DEMO-WB-001';

export const ACTIVITIES = [
  { id: 'bakery', label: 'Retail bakery selling bread, cakes and pastries', hint: 'A shop where customers buy what you bake' },
  { id: 'cafe', label: 'Café or coffee shop', hint: 'Food and drink served to sit in or take away' },
  { id: 'caterer', label: 'Caterer or events food', hint: 'Cooking for events away from your premises' },
  { id: 'market', label: 'Market stall or food van', hint: 'Selling from a stall, pitch or vehicle' },
];
export const PREMISES = [
  { id: 'leased-shop', label: 'One leased shop with equipment kept on site' },
  { id: 'owned-shop', label: 'A shop you own, with equipment kept on site' },
  { id: 'home', label: 'From home' },
  { id: 'mobile', label: 'A stall or van, with no fixed shop' },
];

export const labelOf = (list: { id: string; label: string }[], id: string) => list.find((o) => o.id === id)?.label ?? '';

/* ---------- formatting ---------- */

export const gbp = (n: number, pence = false) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: pence ? 2 : 0, maximumFractionDigits: pence ? 2 : 0 }).format(n);
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
export const shortDate = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
export const money = (raw: string) => Number(raw.replace(/[£,\s]/g, ''));

/** The 12 payment dates: the first today, then the same day each month. */
export function schedule(monthly: number) {
  const first = new Date(`${TODAY}T12:00:00Z`);
  const day = first.getUTCDate();
  return Array.from({ length: 12 }, (_, i) => {
    if (i === 0) return { n: 1, date: TODAY, amount: monthly };
    const d = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, Math.min(day, 28), 12));
    return { n: i + 1, date: d.toISOString().slice(0, 10), amount: monthly };
  });
}

/* ---------- validation ---------- */

export type Errors = Partial<Record<keyof Answers, string>>;

export function employeeError(raw: string): string | undefined {
  const v = raw.trim();
  if (!v) return 'Enter how many people work in the business, including you.';
  if (!/^-?\d+(\.\d+)?$/.test(v)) return 'Enter a number, like 4.';
  if (v.startsWith('-')) return 'The number of employees can’t be negative.';
  if (v.includes('.')) return 'Enter a whole number of people, like 4.';
  if (Number(v) > 250) return 'Enter 250 or fewer. For larger teams, talk to us.';
  return undefined;
}

export const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validate(step: string, a: Answers): Errors {
  const e: Errors = {};
  if (step === 'activity' && !a.activity) e.activity = 'Choose what your business does.';
  if (step === 'details') {
    if (!a.businessName.trim()) e.businessName = 'Enter your business name.';
    if (!a.addressLine.trim()) e.addressLine = 'Enter the first line of your business address.';
    if (!a.city.trim()) e.city = 'Enter the town or city.';
    if (!a.postcode.trim()) e.postcode = 'Enter the postcode.';
    else if (!POSTCODE.test(a.postcode.trim())) e.postcode = 'Enter a UK postcode, like BS1 4QA.';
    const y = a.tradingSince.trim();
    if (!y) e.tradingSince = 'Enter the year you started trading.';
    else if (!/^\d{4}$/.test(y) || Number(y) < 1900 || Number(y) > 2026) e.tradingSince = 'Enter a year between 1900 and 2026, like 2023.';
    if (!a.contactName.trim()) e.contactName = 'Enter your full name.';
    if (!a.email.trim()) e.email = 'Enter your email address.';
    else if (!EMAIL.test(a.email.trim())) e.email = 'Enter an email address like name@example.com.';
  }
  if (step === 'cover') {
    if (!a.coverLiability && !a.coverEquipment) e.coverLiability = 'Choose at least one type of cover.';
    if (a.coverEquipment) {
      const v = a.equipmentAmount.trim();
      if (!v) e.equipmentAmount = 'Enter how much it would cost to replace your equipment.';
      else if (!/^£?[\d,]+$/.test(v) || money(v) <= 0) e.equipmentAmount = 'Enter an amount in whole pounds, like 15,000.';
    }
  }
  if (step === 'premises') {
    if (!a.premises) e.premises = 'Choose where you trade from.';
    const t = a.turnover.trim();
    if (!t) e.turnover = 'Enter your annual turnover.';
    else if (!/^£?[\d,]+$/.test(t) || money(t) <= 0) e.turnover = 'Enter an amount in whole pounds, like 180,000.';
    const em = employeeError(a.employees);
    if (em) e.employees = em;
  }
  if (step === 'history') {
    if (!a.claims) e.claims = 'Tell us whether you’ve made a claim before.';
    if (!a.startDate) e.startDate = 'Enter the date you want cover to start.';
    else if (a.startDate < TODAY) e.startDate = `Cover can’t start before today, ${longDate(TODAY)}.`;
    else if (a.startDate > '2027-03-07') e.startDate = 'Choose a date within the next 3 months.';
  }
  return e;
}

/**
 * The demo only has the two supplied rating responses. Anything outside them is explained, not priced.
 * Each reason says which step can change it.
 */
export function unpriceable(a: Answers): { step: string; text: string }[] {
  const out: { step: string; text: string }[] = [];
  if (!(a.coverLiability && a.coverEquipment)) out.push({ step: 'cover', text: 'This demo prices public liability and business equipment cover together. Choose both to see a price.' });
  else if (money(a.equipmentAmount) !== COVER.equipment) out.push({ step: 'cover', text: `This demo prices ${gbp(COVER.equipment)} of equipment cover. Change the amount to ${gbp(COVER.equipment)} to see a price.` });
  if (a.claims === 'some') out.push({ step: 'history', text: 'This demo prices businesses with no claims in the last 5 years.' });
  const n = Number(a.employees.trim());
  if (!employeeError(a.employees) && !(n in PRICES)) out.push({ step: 'premises', text: `This demo has prices for 2 or 4 employees only. You entered ${n}.` });
  return out;
}

/** The sample answers from the brief, for the demo tools' "fill this step". */
export const SAMPLE: Answers = {
  activity: 'bakery', businessName: 'Willow Bakery', addressLine: '24 Willow Lane', city: 'Bristol', postcode: 'BS1 4QA',
  tradingSince: '2023', contactName: 'Alex Morgan', email: 'alex@willowbakery.example',
  coverLiability: true, coverEquipment: true, equipmentAmount: '15,000',
  premises: 'leased-shop', turnover: '180,000', employees: '2', claims: 'none', startDate: TODAY,
};
