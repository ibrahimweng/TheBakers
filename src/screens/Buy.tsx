// Steps 10 to 12: review and accept the latest quote, pay the first month with a test card, and the policy.

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, CreditCard, Lock, Pencil, Printer, RotateCcw, ShieldCheck } from 'lucide-react';
import { COVER, POSTCODE, TODAY, gbp, longDate, money, schedule, shortDate } from '../lib/data';
import { go } from '../lib/router';
import { TEST_DECLINE, TEST_OK, accept, current, endOf, pay, reset, useStore } from '../lib/store';
import { Btn, EASE_OUT, Field, Notice, Pill, Rows, soft } from '../components/ui';
import { Screen } from '../components/Screen';
import { Tick } from '../components/Flair';
import { Bakery } from '../components/Bakery';
import { Barcode, ReceiptStage, ReceiptStamp } from '../components/Receipt';

// Set when a payment has just gone through, so the covered page celebrates once (not on every reload).
let justBought = false;
import { BackLink, CoverSummary, EditSheet, Steps, focusEditTrigger } from './Quote';

/* ---------- 10: review and accept ---------- */

export function Review() {
  const s = useStore();
  const q = current(s)!;
  const [edit, setEdit] = useState(false);
  const start = s.answers.startDate || TODAY;
  const end = endOf(start);
  const plan = schedule(q.monthly);
  const accepted = s.acceptedId === q.id;
  return (
    <Screen kicker="Willow Bakery" title="Review and accept" lede="Check the cover, dates and payments. Nothing is charged until you pay." wide>
      <Steps at={1} />
      <BackLink to={() => go('quote')} label="Back to your quote" />
      <div className="quote-grid">
        <div className="quote-main">
          {s.acceptanceLost && !accepted && (
            <Notice tone="warn" title="You changed your answers, so please accept again">
              An earlier acceptance doesn’t count once the answers change. Check the details below, then tick the box to accept the latest quote.
            </Notice>
          )}
          <section className="card" aria-labelledby="dates-h">
            <h2 id="dates-h">Dates and payments</h2>
            <Rows rows={[
              ['Cover starts', <b key="s">{longDate(start)}</b>],
              ['Cover ends', <b key="e">{longDate(end)}</b>],
              ['Monthly price', <b key="m">{gbp(q.monthly)} a month</b>],
              ['Payments', `12 equal monthly payments, ${gbp(q.monthly * 12)} in total`],
              ['Due today', `${gbp(q.monthly)}, the first payment`],
              ['Extra fees', 'None'],
            ]} />
            <details className="schedule">
              <summary>See all 12 payment dates</summary>
              <table>
                <caption className="sr-only">Payment schedule</caption>
                <thead><tr><th scope="col">Payment</th><th scope="col">Date</th><th scope="col">Amount</th></tr></thead>
                <tbody>
                  {plan.map((p) => (
                    <tr key={p.n}><td>{p.n} of 12</td><td>{shortDate(p.date)}{p.n === 1 ? ' (today)' : ''}</td><td>{gbp(p.amount, true)}</td></tr>
                  ))}
                </tbody>
                <tfoot><tr><th scope="row" colSpan={2}>Total</th><td>{gbp(q.monthly * 12, true)}</td></tr></tfoot>
              </table>
            </details>
          </section>
          <CoverSummary title="Your cover" />
        </div>
        <aside className="quote-side">
          <section className="card accept-card" aria-labelledby="acc-h">
            <h2 id="acc-h">Accept your quote</h2>
            <label className={`accept ${accepted ? 'on' : ''}`} htmlFor="accept">
              <input id="accept" type="checkbox" checked={accepted} onChange={(e) => accept(e.target.checked)} />
              <span className="check-box" aria-hidden><Tick /></span>
              <span>I’ve checked these details and accept quote {q.id} for {s.answers.businessName} with <b>{q.employees} employees</b>: <b>{gbp(q.monthly)} a month</b> for 12 months, {gbp(q.monthly * 12)} in total, with cover from {longDate(start)} to {longDate(end)}.</span>
            </label>
            <Btn kind="primary" className="full" disabled={!accepted} onClick={() => go('checkout')}>Continue to payment <ArrowRight size={16} aria-hidden /></Btn>
            <p className="fine center">{accepted ? 'Nothing is charged until you pay.' : 'Tick the box to accept the latest quote.'}</p>
            <p className="accept-edit">Something wrong? <button type="button" className="link change" onClick={() => setEdit(true)} data-edit-trigger><Pencil size={14} aria-hidden /> Edit answers</button></p>
          </section>
        </aside>
      </div>
      <AnimatePresence>{edit && <EditSheet onClose={() => { setEdit(false); setTimeout(focusEditTrigger, 30); }} />}</AnimatePresence>
    </Screen>
  );
}

/* ---------- 11: demo checkout ---------- */

// Kept in memory only: entered card details survive moving between pages, never a reload, and are never stored.
const card = { name: '', number: '', expiry: '', cvc: '', postcode: '' };

const digits = (v: string) => v.replace(/\D/g, '');
const groups = (v: string) => digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ');

function cardErrors(c: typeof card) {
  const e: Partial<Record<keyof typeof card, string>> = {};
  if (!c.name.trim()) e.name = 'Enter the name on the card.';
  const n = digits(c.number);
  if (!n) e.number = 'Enter a card number.';
  else if (n.length !== 16) e.number = 'Enter all 16 digits.';
  else if (n !== TEST_OK && n !== TEST_DECLINE) e.number = 'This demo only accepts the two test cards shown above. Please don’t use a real card.';
  const m = c.expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!c.expiry.trim()) e.expiry = 'Enter the expiry date.';
  else if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) e.expiry = 'Enter the expiry as MM/YY, like 12/28.';
  else if (Number(m[2]) < 26 || (Number(m[2]) === 26 && Number(m[1]) < 12)) e.expiry = 'This card has expired. Use a future date, like 12/28.';
  if (!c.cvc.trim()) e.cvc = 'Enter the 3-digit security code.';
  else if (!/^\d{3}$/.test(c.cvc.trim())) e.cvc = 'Enter the 3 digits on the back of the card.';
  if (!c.postcode.trim()) e.postcode = 'Enter the billing postcode.';
  else if (!POSTCODE.test(c.postcode.trim())) e.postcode = 'Enter a UK postcode, like BS1 4QA.';
  return e;
}

export function Checkout() {
  const s = useStore();
  const q = current(s)!;
  const [c, setC] = useState(() => ({ ...card, name: card.name || s.answers.contactName, postcode: card.postcode || s.answers.postcode }));
  const [tried, setTried] = useState(false);
  const errs = cardErrors(c);
  const shown = tried ? errs : {};
  const busy = s.pay.status === 'processing';
  const failed = s.pay.status === 'failed';
  const lock = useRef(false);
  const errRef = useRef<HTMLDivElement>(null);
  useEffect(() => { Object.assign(card, c); }, [c]);
  useEffect(() => { if (failed) errRef.current?.focus(); }, [failed, s.pay.attempts]);
  useEffect(() => { if (s.pay.status === 'paid') { justBought = true; go('done', { replace: true }); } }, [s.pay.status]);
  const put = (k: keyof typeof card) => (v: string) => setC((x) => ({ ...x, [k]: k === 'number' ? groups(v) : k === 'postcode' ? v.toUpperCase() : k === 'cvc' ? digits(v).slice(0, 3) : k === 'expiry' ? expiry(v) : v }));
  const submit = async () => {
    if (lock.current || busy) return;
    if (Object.keys(errs).length) {
      setTried(true);
      setTimeout(() => document.querySelector<HTMLElement>('.pay-form [aria-invalid="true"]')?.focus(), 30);
      return;
    }
    lock.current = true;
    await pay(digits(c.number));
    lock.current = false;
  };
  return (
    <Screen kicker="Willow Bakery" title="Pay your first month" wide>
      <Steps at={2} />
      {!busy && <BackLink to={() => go('review')} label="Back to review" />}
      <div className="quote-grid side-first">
        <div className="quote-main">
          <div className="test-banner" role="note">
            <span className="test-tag">Demo checkout</span>
            <p><b>No real payment is taken.</b> Use a test card with any future expiry, like 12/28, and any 3-digit code.</p>
            <ul>
              <li><code>4242 4242 4242 4242</code> pays successfully</li>
              <li><code>4000 0000 0000 0002</code> is declined, to see a failed payment</li>
            </ul>
            <Btn kind="quiet" disabled={busy} onClick={() => setC((x) => ({ ...x, number: groups(TEST_OK), expiry: '12/28', cvc: '123' }))}><CreditCard size={15} aria-hidden /> Fill the successful test card</Btn>
          </div>
          <AnimatePresence>
            {failed && s.pay.error && (
              <motion.div ref={errRef} tabIndex={-1} className="focus-target" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={soft}>
                <Notice
                  tone="bad"
                  title="Your payment didn’t go through"
                  action={<Btn kind="quiet" onClick={() => setC((x) => ({ ...x, number: groups(TEST_OK) }))}><RotateCcw size={15} aria-hidden /> Switch to the 4242 test card</Btn>}
                >
                  {s.pay.error} Your accepted quote of {gbp(q.monthly)} a month is unchanged, and your details are still filled in. Check the card and try again.
                </Notice>
              </motion.div>
            )}
          </AnimatePresence>
          <form className="pay-form card" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }} aria-busy={busy || undefined}>
            <h2>Card details</h2>
            <fieldset disabled={busy} className="pay-fields">
              <legend className="sr-only">Test card details</legend>
              <Field id="cc-name" label="Name on card" autoComplete="cc-name" value={c.name} error={shown.name} onChange={put('name')} />
              <Field id="cc-number" label="Card number" inputMode="numeric" autoComplete="cc-number" value={c.number} error={shown.number} onChange={put('number')} placeholder="1234 5678 9012 3456" />
              <div className="field-row">
                <Field id="cc-exp" label="Expiry date" hint="MM/YY" width="short" inputMode="numeric" autoComplete="cc-exp" value={c.expiry} error={shown.expiry} onChange={put('expiry')} />
                <Field id="cc-csc" label="Security code" hint="3 digits on the back" width="short" inputMode="numeric" autoComplete="cc-csc" value={c.cvc} error={shown.cvc} onChange={put('cvc')} />
              </div>
              <Field id="cc-postcode" label="Billing postcode" width="short" autoComplete="postal-code" value={c.postcode} error={shown.postcode} onChange={put('postcode')} />
            </fieldset>
            <Btn kind="solar" type="submit" className="full pay-btn" busy={busy} disabled={busy}>
              {busy ? 'Processing your payment…' : failed ? `Try again: pay ${gbp(q.monthly, true)}` : `Pay ${gbp(q.monthly, true)} now`}
            </Btn>
            <p className="fine center" aria-live="polite">{busy ? 'Please don’t close this page. This takes a few seconds.' : <><Lock size={12} aria-hidden /> Payment 1 of 12. The rest are taken on the 7th of each month.</>}</p>
          </form>
        </div>
        <aside className="quote-side">
          <section className="card" aria-labelledby="ord-h">
            <h2 id="ord-h">You’re buying</h2>
            <Rows rows={[
              ['Cover', 'Public liability and business equipment'],
              ['Employees', String(q.employees)],
              ['Dates', `${shortDate(s.answers.startDate || TODAY)} to ${shortDate(endOf(s.answers.startDate || TODAY))}`],
              ['Price', `${gbp(q.monthly)} a month, ${gbp(q.monthly * 12)} in total`],
              ['Due today', <b key="d">{gbp(q.monthly, true)}</b>],
            ]} />
          </section>
        </aside>
      </div>
    </Screen>
  );
}

const expiry = (v: string) => {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};

/* ---------- 12: confirmation ---------- */

/** Three columns only when there's room for the receipt with a card either side. */
function useWide() {
  const q = '(min-width: 1000px)';
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setWide(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return wide;
}

export function Done() {
  const s = useStore();
  const p = s.policy!;
  const r = s.receipt!;
  const first = s.answers.contactName.split(' ')[0] || 'there';
  const next = schedule(p.monthly)[1];
  const [fresh] = useState(() => { const f = justBought; justBought = false; return f; });
  const [landed, setLanded] = useState(!fresh);
  const wide = useWide();
  // The policy slides out to the left of the receipt and the cover to the right; stacked, they rise.
  const side = (dir: 1 | -1, delay = 0) => ({
    initial: fresh ? { opacity: 0, x: wide ? dir * 48 : 0, y: wide ? 0 : 18 } : false as const,
    animate: landed ? { opacity: 1, x: 0, y: 0 } : undefined,
    transition: { duration: 0.65, ease: EASE_OUT, delay },
  });
  return (
    <Screen kicker="Purchase complete" title={`You’re covered, ${first}.`} lede={`Here are your receipt and policy. We’ve also sent them to ${s.answers.email}. (This demo sends no email.)`} wide>
      <div className="done-grid">
        <ReceiptStage fresh={fresh} labelledBy="rec-h" onLanded={() => setLanded(true)}>
          <div className="rc-head">
            <Bakery theme="print" still className="rc-logo" />
            <p className="rc-brand"><b>kept</b> business insurance</p>
            <h2 id="rec-h" className="rc-title">Payment receipt</h2>
          </div>
          <hr className="rc-cut" />
          <dl className="rc-rows">
            <div><dt>Receipt</dt><dd>{r.ref}</dd></div>
            <div><dt>Date</dt><dd>{longDate(r.paidOn)}</dd></div>
            <div><dt>Card</dt><dd>Test card ending {r.card}</dd></div>
          </dl>
          <hr className="rc-cut" />
          <div className="rc-item">
            <div><span>Business insurance</span><small>Payment 1 of 12</small></div>
            <span>{gbp(r.amount, true)}</span>
          </div>
          <hr className="rc-cut" />
          <div className="rc-total">
            <span>Total paid</span>
            <b>{gbp(r.amount, true)}</b>
            <ReceiptStamp>Paid<small>{shortDate(r.paidOn)}</small></ReceiptStamp>
          </div>
          <hr className="rc-cut" />
          <dl className="rc-rows">
            <div><dt>Next payment</dt><dd>{gbp(next.amount)} on {longDate(next.date)}</dd></div>
          </dl>
          <Barcode code={r.ref} />
          <p className="rc-foot">Thank you, {first}. This demo takes no real money.</p>
        </ReceiptStage>

        <motion.section className="card policy" aria-labelledby="pol-h" {...side(1)}>
          <div className="policy-top">
            <span className="policy-mark" aria-hidden><ShieldCheck size={22} /></span>
            <div>
              <h2 id="pol-h">Business insurance · Willow Bakery</h2>
              <p className="muted">{s.answers.addressLine}, {s.answers.city}, {s.answers.postcode}</p>
            </div>
            <Pill tone="good"><Check size={13} aria-hidden /> Active · demo policy</Pill>
          </div>
          <Rows rows={[
            ['Policy reference', <b key="r" className="mono">{p.ref}</b>],
            ['Cover dates', <b key="d">{longDate(p.start)} to {longDate(p.end)}</b>],
            ['Employees', <b key="e">{p.employees}</b>],
            ['Price', <b key="p">{gbp(p.monthly)} a month, 12 payments, {gbp(p.total)} in total</b>],
          ]} />
        </motion.section>

        <div className="done-right">
          <motion.section className="card" aria-labelledby="cov-h" {...side(-1, 0.06)}>
            <h2 id="cov-h">Your cover</h2>
            <Rows rows={[
              ['Public liability', `Up to ${gbp(COVER.liability)}`],
              ['Business equipment', `${gbp(money(s.answers.equipmentAmount))} of cover`],
              ['Equipment excess', `${gbp(COVER.excess)} per equipment claim`],
              ['Not covered', 'Stock spoilage'],
            ]} />
          </motion.section>
          <motion.div className="done-actions" {...side(-1, 0.12)}>
            <Btn kind="quiet" className="full" onClick={() => window.print()}><Printer size={15} aria-hidden /> Print or save as PDF</Btn>
            <Btn kind="link" className="full" onClick={() => { reset(); go('activity', { replace: true }); }}>Start the demo again</Btn>
          </motion.div>
        </div>
      </div>
    </Screen>
  );
}
