// The few controls everything is built from: one look for every field, choice and button.

import { forwardRef, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Check, Info, Loader2 } from 'lucide-react';

export const EASE = [0.65, 0, 0.35, 1] as const;
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const soft = { duration: 0.42, ease: EASE };

export function Logo() {
  return (
    <span className="logo" aria-label="Kept">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
        <rect width="24" height="24" rx="8" fill="var(--ink)" />
        <path d="M6.5 13 L12 7.5 L17.5 13" stroke="var(--solar)" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8.5 16.5 H15.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      kept
    </span>
  );
}

/** A tick that draws itself when its box or choice is selected. */
export function Tick({ size = 14 }: { size?: number }) {
  return (
    <svg className="tick" viewBox="0 0 16 16" width={size} height={size} aria-hidden focusable="false">
      <path d="M3.5 8.6 L6.6 11.6 L12.6 4.8" />
    </svg>
  );
}

export function ErrorText({ id, text }: { id: string; text?: string }) {
  return (
    <AnimatePresence initial={false}>
      {text && (
        <motion.p id={id} className="field-error" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={soft}>
          <AlertCircle size={15} aria-hidden /> <span><span className="sr-only">Error: </span>{text}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email';
  autoComplete?: string;
  prefix?: string;
  width?: 'full' | 'short' | 'mid';
  min?: string;
  max?: string;
  disabled?: boolean;
  placeholder?: string;
};

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(p, ref) {
  const described = [p.hint ? `${p.id}-hint` : '', p.error ? `${p.id}-error` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field w-${p.width ?? 'full'} ${p.error ? 'has-error' : ''}`}>
      <label htmlFor={p.id} className="field-label">{p.label}</label>
      {p.hint && <p id={`${p.id}-hint`} className="field-hint">{p.hint}</p>}
      <ErrorText id={`${p.id}-error`} text={p.error} />
      <div className="field-box">
        {p.prefix && <span className="field-prefix" aria-hidden>{p.prefix}</span>}
        <input
          ref={ref}
          id={p.id}
          name={p.id}
          type={p.type ?? 'text'}
          inputMode={p.inputMode}
          autoComplete={p.autoComplete ?? 'off'}
          value={p.value}
          min={p.min}
          max={p.max}
          disabled={p.disabled}
          placeholder={p.placeholder}
          aria-invalid={p.error ? true : undefined}
          aria-describedby={described}
          onChange={(e) => p.onChange(e.target.value)}
        />
      </div>
    </div>
  );
});

export function Choices({ name, legend, hint, error, options, value, onChange }: {
  name: string; legend: string; hint?: string; error?: string;
  options: { id: string; label: string; hint?: string }[]; value: string; onChange: (v: string) => void;
}) {
  return (
    <fieldset className={`choices ${error ? 'has-error' : ''}`} aria-describedby={[hint ? `${name}-hint` : '', error ? `${name}-error` : ''].filter(Boolean).join(' ') || undefined}>
      <legend className="field-label">{legend}</legend>
      {hint && <p id={`${name}-hint`} className="field-hint">{hint}</p>}
      <ErrorText id={`${name}-error`} text={error} />
      <div className="choice-list">
        {options.map((o) => (
          <label key={o.id} className={`choice ${value === o.id ? 'on' : ''}`}>
            <input type="radio" name={name} id={`${name}-${o.id}`} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} />
            <span className="choice-dot" aria-hidden />
            <span className="choice-text">
              <span className="choice-label">{o.label}</span>
              {o.hint && <span className="choice-hint">{o.hint}</span>}
            </span>
            <span className="choice-tick" aria-hidden><Tick size={13} /></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Btn({ children, kind = 'primary', busy, className = '', ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'quiet' | 'solar' | 'link' | 'ghost'; busy?: boolean }) {
  return (
    <button type="button" {...rest} className={`btn btn-${kind} ${busy ? 'is-busy' : ''} ${className}`} aria-busy={busy || undefined} aria-disabled={rest.disabled || busy || undefined}>
      {busy && <Loader2 className="spin" size={17} aria-hidden />}
      {children}
    </button>
  );
}

export function Notice({ tone = 'info', title, children, action }: { tone?: 'info' | 'bad' | 'warn' | 'good'; title: string; children?: ReactNode; action?: ReactNode }) {
  const Icon = tone === 'good' ? Check : tone === 'info' ? Info : AlertCircle;
  return (
    <motion.div className={`notice tone-${tone}`} role={tone === 'bad' ? 'alert' : 'status'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={soft}>
      <span className="notice-icon" aria-hidden><Icon size={16} /></span>
      <div className="notice-body">
        <strong>{title}</strong>
        {children && <div className="notice-text">{children}</div>}
        {action && <div className="notice-action">{action}</div>}
      </div>
    </motion.div>
  );
}

/** A labelled status pill: always words and an icon, never colour alone. */
export function Pill({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'plain' | 'solar'; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

export function Rows({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="rows">
      {rows.map(([k, v], i) => (
        <div key={i} className="row">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
