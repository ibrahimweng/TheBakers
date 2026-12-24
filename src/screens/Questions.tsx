// Steps 01 to 05: the questions, one small page at a time, then a summary to check and submit.

import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Pencil, Shield, Wrench, X } from 'lucide-react';
import { ACTIVITIES, COVER, PREMISES, TODAY, gbp, labelOf, longDate, money, unpriceable, validate, type Errors } from '../lib/data';
import { QUESTIONS, go, type StepId } from '../lib/router';
import { generate, markDone, setAnswers, useStore, type Answers } from '../lib/store';
import { Btn, Choices, ErrorText, Field, Notice, Rows, soft } from '../components/ui';
import { Screen } from '../components/Screen';
import { Tick } from '../components/Flair';

const order = QUESTIONS.map((q) => q.id) as StepId[];

/** Progress, title, the form and the two buttons. */
function StepFrame({ step, fromCheck, children, errors, onTried }: { step: StepId; fromCheck: boolean; children: ReactNode; errors: Errors; onTried: () => void }) {
  const i = order.indexOf(step);
  const q = QUESTIONS[i];
  const next = () => {
    if (Object.keys(errors).length) {
      onTried();
      // Move to the first problem, after the error text has rendered.
      setTimeout(() => {
        const first = document.querySelector<HTMLElement>('[aria-invalid="true"], .has-error input');
        first?.focus();
      }, 30);
      return;
    }
    markDone(step);
    go(fromCheck ? 'check' : order[i + 1]);
  };
  return (
    <Screen
      kicker={`Step ${i + 1} of ${order.length}`}
      title={q.title}
      progress={(i + 1) / order.length}
    >
      <form className="step-form" noValidate onSubmit={(e) => { e.preventDefault(); next(); }}>
        {children}
        <div className="actions">
          {i > 0 && !fromCheck && <Btn kind="quiet" onClick={() => go(order[i - 1])}><ArrowLeft size={16} aria-hidden /> Back</Btn>}
          {fromCheck && <Btn kind="quiet" onClick={() => go('check')}><ArrowLeft size={16} aria-hidden /> Back to summary</Btn>}
          <Btn kind="primary" type="submit" className="grow">{fromCheck ? 'Save and return to summary' : 'Continue'} <ArrowRight size={16} aria-hidden /></Btn>
        </div>
      </form>
    </Screen>
  );
}

/** Errors only show after the first Continue; then they update as the customer types. */
function useStep(step: StepId) {
  const { answers } = useStore();
  const [tried, setTried] = useState(false);
  const all = validate(step, answers);
  const shown = tried ? all : {};
  return { a: answers, errors: all, shown, tried: () => setTried(true) };
}

export function Activity({ fromCheck }: { fromCheck: boolean }) {
  const { a, errors, shown, tried } = useStep('activity');
  return (
    <StepFrame step="activity" fromCheck={fromCheck} errors={errors} onTried={tried}>
      <Choices
        name="activity"
        legend="Choose the closest match"
        hint="This helps us offer the right cover."
        options={ACTIVITIES}
        value={a.activity}
        error={shown.activity}
        onChange={(v) => setAnswers({ activity: v })}
      />
    </StepFrame>
  );
}

export function Details({ fromCheck }: { fromCheck: boolean }) {
  const { a, errors, shown, tried } = useStep('details');
  return (
    <StepFrame step="details" fromCheck={fromCheck} errors={errors} onTried={tried}>
      <section className="group" aria-labelledby="g-business">
        <h2 id="g-business" className="group-title">The business</h2>
        <Field id="businessName" label="Business name" autoComplete="organization" value={a.businessName} error={shown.businessName} onChange={(v) => setAnswers({ businessName: v })} />
        <Field id="addressLine" label="Address line 1" hint="Where you trade from" autoComplete="address-line1" value={a.addressLine} error={shown.addressLine} onChange={(v) => setAnswers({ addressLine: v })} />
        <div className="field-row">
          <Field id="city" label="Town or city" width="mid" autoComplete="address-level2" value={a.city} error={shown.city} onChange={(v) => setAnswers({ city: v })} />
          <Field id="postcode" label="Postcode" width="short" autoComplete="postal-code" value={a.postcode} error={shown.postcode} onChange={(v) => setAnswers({ postcode: v.toUpperCase() })} />
        </div>
        <Field id="tradingSince" label="Year you started trading" width="short" inputMode="numeric" placeholder="YYYY" value={a.tradingSince} error={shown.tradingSince} onChange={(v) => setAnswers({ tradingSince: v.replace(/[^\d]/g, '').slice(0, 4) })} />
      </section>
      <section className="group" aria-labelledby="g-contact">
        <h2 id="g-contact" className="group-title">Who we should contact</h2>
        <Field id="contactName" label="Your full name" autoComplete="name" value={a.contactName} error={shown.contactName} onChange={(v) => setAnswers({ contactName: v })} />
        <Field id="email" label="Email address" hint="We send your quote and policy documents here." type="email" inputMode="email" autoComplete="email" value={a.email} error={shown.email} onChange={(v) => setAnswers({ email: v.trim() })} />
      </section>
    </StepFrame>
  );
}

/** Plain-language cover, so the owner knows what they're choosing. */
export function CoverFacts({ which, summary = false }: { which: 'liability' | 'equipment'; summary?: boolean }) {
  if (which === 'liability') return (
    <ul className="facts">
      {!summary && <li><Check size={15} aria-hidden /> <span><b>Up to {gbp(COVER.liability)}</b> for each claim</span></li>}
      <li><Check size={15} aria-hidden /> <span>Legal costs if someone takes you to court</span></li>
    </ul>
  );
  return (
    <ul className="facts">
      <li><Check size={15} aria-hidden /> <span>Covers ovens, mixers, display fridges and tills</span></li>
      <li><Check size={15} aria-hidden /> <span><b>{gbp(COVER.excess)} excess:</b> you pay the first {gbp(COVER.excess)} of each equipment claim</span></li>
      <li className="not"><X size={15} aria-hidden /> <span><b>Not covered: stock spoilage.</b> If a fridge breaks down we cover the fridge, not the food that spoils in it.</span></li>
    </ul>
  );
}

function CoverCard({ id, icon, title, text, checked, onToggle, children }: { id: string; icon: ReactNode; title: string; text: string; checked: boolean; onToggle: (v: boolean) => void; children?: ReactNode }) {
  return (
    <div className={`cover-card ${checked ? 'on' : ''}`}>
      <label className="cover-head" htmlFor={id}>
        <input type="checkbox" id={id} checked={checked} onChange={(e) => onToggle(e.target.checked)} />
        <span className="check-box" aria-hidden><Tick /></span>
        <span className="cover-icon" aria-hidden>{icon}</span>
        <span className="cover-title">
          <strong>{title}</strong>
          <span>{text}</span>
        </span>
      </label>
      {children}
    </div>
  );
}

export function Cover({ fromCheck }: { fromCheck: boolean }) {
  const { a, errors, shown, tried } = useStep('cover');
  return (
    <StepFrame step="cover" fromCheck={fromCheck} errors={errors} onTried={tried}>
      <fieldset className={`choices ${shown.coverLiability ? 'has-error' : ''}`}>
        <legend className="field-label">Choose the cover you need</legend>
        <p className="field-hint">Most bakeries choose both.</p>
        <ErrorText id="coverLiability-error" text={shown.coverLiability} />
        <div className="cover-list">
          <CoverCard
            id="coverLiability"
            icon={<Shield size={18} />}
            title="Public liability"
            text="Covers you if a customer or member of the public is hurt, or their property is damaged, because of your business. For example, someone slips on a wet floor in the shop."
            checked={a.coverLiability}
            onToggle={(v) => setAnswers({ coverLiability: v })}
          >
            <CoverFacts which="liability" />
          </CoverCard>
          <CoverCard
            id="coverEquipment"
            icon={<Wrench size={18} />}
            title="Business equipment"
            text="Pays to repair or replace the equipment you rely on if it’s damaged, breaks down after an accident, or is stolen."
            checked={a.coverEquipment}
            onToggle={(v) => setAnswers({ coverEquipment: v })}
          >
            <CoverFacts which="equipment" />
            <AnimatePresence initial={false}>
              {a.coverEquipment && (
                <motion.div className="cover-extra" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={soft}>
                  <Field
                    id="equipmentAmount"
                    label="How much would it cost to replace all your equipment?"
                    hint="Add up ovens, mixers, fridges, display cases and tills at today’s prices."
                    prefix="£"
                    width="mid"
                    inputMode="numeric"
                    value={a.equipmentAmount}
                    error={shown.equipmentAmount}
                    onChange={(v) => setAnswers({ equipmentAmount: v.replace(/[^\d,]/g, '') })}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </CoverCard>
        </div>
      </fieldset>
    </StepFrame>
  );
}

export function Premises({ fromCheck }: { fromCheck: boolean }) {
  const { a, errors, shown, tried } = useStep('premises');
  return (
    <StepFrame step="premises" fromCheck={fromCheck} errors={errors} onTried={tried}>
      <Choices name="premises" legend="Where do you trade from?" options={PREMISES} value={a.premises} error={shown.premises} onChange={(v) => setAnswers({ premises: v })} />
      <Field id="turnover" label="Annual turnover" hint="Your total sales in a year, before any costs." prefix="£" width="mid" inputMode="numeric" value={a.turnover} error={shown.turnover} onChange={(v) => setAnswers({ turnover: v.replace(/[^\d,]/g, '') })} />
      <Field id="employees" label="How many people work in the business?" hint="Count everyone, full or part time, including you." width="short" inputMode="numeric" value={a.employees} error={shown.employees} onChange={(v) => setAnswers({ employees: v })} />
    </StepFrame>
  );
}

export function History({ fromCheck }: { fromCheck: boolean }) {
  const { a, errors, shown, tried } = useStep('history');
  return (
    <StepFrame step="history" fromCheck={fromCheck} errors={errors} onTried={tried}>
      <Choices
        name="claims"
        legend="Have you made a business insurance claim in the last 5 years?"
        options={[{ id: 'none', label: 'No, never' }, { id: 'some', label: 'Yes' }]}
        value={a.claims}
        error={shown.claims}
        onChange={(v) => setAnswers({ claims: v as Answers['claims'] })}
      />
      <Field id="startDate" label="When should your cover start?" hint={`The earliest is today, ${longDate(TODAY)}.`} type="date" width="mid" min={TODAY} max="2027-03-07" value={a.startDate} error={shown.startDate} onChange={(v) => setAnswers({ startDate: v })} />
    </StepFrame>
  );
}

/* ---------- 05: check the answers and submit ---------- */

export function answerSections(a: Answers) {
  return [
    { step: 'activity' as StepId, title: 'What the business does', rows: [['Activity', labelOf(ACTIVITIES, a.activity)]] },
    { step: 'details' as StepId, title: 'The business and contact', rows: [
      ['Business name', a.businessName], ['Address', `${a.addressLine}, ${a.city}, ${a.postcode}`], ['Trading since', a.tradingSince],
      ['Contact', a.contactName], ['Email', a.email],
    ] },
    { step: 'cover' as StepId, title: 'Cover', rows: [
      ['Public liability', a.coverLiability ? `Up to ${gbp(COVER.liability)}` : 'Not chosen'],
      ['Business equipment', a.coverEquipment ? `${gbp(money(a.equipmentAmount))} of cover, ${gbp(COVER.excess)} excess` : 'Not chosen'],
      ...(a.coverEquipment ? [['Not covered', 'Stock spoilage']] : []),
    ] },
    { step: 'premises' as StepId, title: 'Premises and people', rows: [
      ['Premises', labelOf(PREMISES, a.premises)], ['Annual turnover', gbp(money(a.turnover))], ['Employees', a.employees.trim()],
    ] },
    { step: 'history' as StepId, title: 'Claims and start date', rows: [
      ['Previous claims', a.claims === 'none' ? 'None' : 'Yes'], ['Cover starts', a.startDate ? longDate(a.startDate) : ''],
    ] },
  ];
}

export function CheckAnswers({ onSubmit }: { onSubmit: () => void }) {
  const s = useStore();
  const issues = unpriceable(s.answers);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (s.gen === 'idle') setBusy(false); }, [s.gen]);
  const submit = () => {
    if (busy || issues.length) return;
    setBusy(true);
    onSubmit();
  };
  return (
    <Screen kicker={`Step ${order.length} of ${order.length}`} title="Check your answers" progress={1} lede="Make sure everything is right before we price your cover. You can change any section.">
      {issues.length > 0 && (
        <Notice tone="warn" title="We can’t price these answers in this demo">
          <ul className="issue-list">
            {issues.map((x) => <li key={x.text}>{x.text} <button type="button" className="link" onClick={() => go(x.step as StepId, { fromCheck: true })}>Change this</button></li>)}
          </ul>
        </Notice>
      )}
      <div className="summary">
        {answerSections(s.answers).map((sec) => (
          <section key={sec.title} className="summary-card" aria-labelledby={`sum-${sec.step}`}>
            <div className="summary-head">
              <h2 id={`sum-${sec.step}`}>{sec.title}</h2>
              <button type="button" className="link change" onClick={() => go(sec.step, { fromCheck: true })}>
                <Pencil size={14} aria-hidden /> Change<span className="sr-only"> {sec.title.toLowerCase()}</span>
              </button>
            </div>
            <Rows rows={sec.rows.map(([k, v]) => [k, v] as [string, string])} />
          </section>
        ))}
      </div>
      <div className="actions">
        <Btn kind="quiet" onClick={() => go('history')}><ArrowLeft size={16} aria-hidden /> Back</Btn>
        <Btn kind="primary" className="grow" onClick={submit} busy={busy} disabled={issues.length > 0}>
          {busy ? 'Submitting…' : 'Submit and get my quote'} {!busy && <ArrowRight size={16} aria-hidden />}
        </Btn>
      </div>
      <p className="fine center">By submitting you confirm the answers are true to the best of your knowledge.</p>
    </Screen>
  );
}

export const startQuote = () => { go('quote'); void generate(); };
