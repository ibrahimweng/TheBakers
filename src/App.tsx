import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Check, CloudCheck, FlaskConical, History as HistoryIcon, RotateCcw, X } from 'lucide-react';
import { SAMPLE, validate } from './lib/data';
import { QUESTIONS, allowed, go, useHash, type Route, type StepId } from './lib/router';
import { dismissResumed, getState, reset, setAnswers, setDemo, useStore, type Answers } from './lib/store';
import { Btn, EASE, Logo } from './components/ui';
import { Activity, CheckAnswers, Cover, Details, History, Premises, startQuote } from './screens/Questions';
import { QuoteScreen } from './screens/Quote';
import { Checkout, Done, Review } from './screens/Buy';
import { Bakery } from './components/Bakery';
import { onSoundChange, setSound, soundOn, wireSounds } from './lib/sound';

const QUESTION_IDS = QUESTIONS.map((q) => q.id) as string[];

export default function App() {
  const s = useStore();
  const { route: want, fromCheck } = useHash();
  const route = allowed(want, s);
  useEffect(() => { if (route !== want) go(route, { replace: true }); }, [route, want]);
  // The welcome-back note belongs to the page the customer came back to. Moving on clears it.
  const landed = useRef(route);
  useEffect(() => { if (route !== landed.current && getState().resumed) dismissResumed(); }, [route]);
  const isQuestion = QUESTION_IDS.includes(route);
  useEffect(() => wireSounds(), []);

  return (
    <MotionConfig reducedMotion="user">
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <Logo />
          <span className="top-title">Business insurance for small food businesses</span>
          <SaveState />
        </div>
      </header>
      <main id="main" className={`app-main ${isQuestion ? 'with-rail' : ''}`}>
        <AnimatePresence initial={false}>{s.resumed && <Resumed />}</AnimatePresence>
        {isQuestion ? (
          <div className="q-layout">
            <Rail at={route as StepId} />
            <div className="bake-strip" aria-hidden><Bakery /></div>
            <Page route={route} fromCheck={fromCheck && route === want} />
          </div>
        ) : (
          <Page route={route} fromCheck={false} />
        )}
      </main>
      <DemoTools route={route} />
    </MotionConfig>
  );
}

function Page({ route, fromCheck }: { route: Route; fromCheck: boolean }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={route} className="page" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }}>
        {route === 'activity' && <Activity fromCheck={fromCheck} />}
        {route === 'details' && <Details fromCheck={fromCheck} />}
        {route === 'cover' && <Cover fromCheck={fromCheck} />}
        {route === 'premises' && <Premises fromCheck={fromCheck} />}
        {route === 'history' && <History fromCheck={fromCheck} />}
        {route === 'check' && <CheckAnswers onSubmit={startQuote} />}
        {route === 'quote' && <QuoteScreen />}
        {route === 'review' && <Review />}
        {route === 'checkout' && <Checkout />}
        {route === 'done' && <Done />}
      </motion.div>
    </AnimatePresence>
  );
}

/** The six quote steps down the side on larger screens. Finished steps can be opened again. */
function Rail({ at }: { at: StepId }) {
  const s = useStore();
  const i = QUESTIONS.findIndex((q) => q.id === at);
  return (
    <div className="rail">
    <div className="art-panel rail-art"><Bakery /></div>
    <nav aria-label="Quote steps">
      <p className="rail-head">Your quote</p>
      <ol>
        {QUESTIONS.map((q, n) => {
          const finished = n < i || (s.done.includes(q.id) && !Object.keys(validate(q.id, s.answers)).length && n !== i);
          const state = n === i ? 'now' : finished ? 'done' : 'todo';
          const label = q.id === 'details' ? 'Business and contact' : q.id === 'activity' ? 'Business activity' : q.section;
          const inner = (
            <>
              <span className="rail-dot" aria-hidden>{state === 'done' ? <Check size={12} /> : n + 1}</span>
              <span>{label}</span>
              <span className="sr-only">{state === 'done' ? ', done' : state === 'now' ? ', current step' : ', not started'}</span>
            </>
          );
          return (
            <li key={q.id} className={`is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
              {state === 'done' && n <= QUESTION_IDS.indexOf(firstOpen()) ? <button type="button" onClick={() => go(q.id)}>{inner}</button> : <span className="rail-item">{inner}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
    </div>
  );
}
const firstOpen = () => allowed('check', getState());

function SaveState() {
  const { savedAt, policy } = useStore();
  // Once bought, the policy card says it's active; the top bar doesn't repeat it.
  if (policy) return null;
  return (
    <span className="save-state" title="Saved in this browser. Close the tab and come back to carry on.">
      <CloudCheck size={15} aria-hidden /> <span className="save-text">{savedAt ? 'Saved on this device' : 'Saves as you go'}</span>
    </span>
  );
}

function Resumed() {
  const s = useStore();
  const where = s.policy ? 'your policy' : s.quotes.length ? 'your quote' : 'your next unanswered question';
  return (
    <motion.div className="resumed" role="status" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease: EASE }}>
      <div className="resumed-in">
        <HistoryIcon size={17} aria-hidden />
        <p><b>Welcome back.</b> We kept your answers, so we’ve brought you to {where}.</p>
        <button type="button" className="link" onClick={() => { reset(); go('activity', { replace: true }); }}>Start over</button>
        <button type="button" className="icon-btn sm" aria-label="Dismiss" onClick={dismissResumed}><X size={15} /></button>
      </div>
    </motion.div>
  );
}

/** For reviewers only: trigger the failure states, fill answers and reset. Clearly separate from the product. */
function DemoTools({ route }: { route: Route }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [sound, setSoundState] = useState(soundOn());
  useEffect(() => onSoundChange(() => setSoundState(soundOn())), []);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [open]);
  const fillable = QUESTION_IDS.includes(route) && route !== 'check';
  const fill = () => {
    const keys: Record<string, (keyof Answers)[]> = {
      activity: ['activity'],
      details: ['businessName', 'addressLine', 'city', 'postcode', 'tradingSince', 'contactName', 'email'],
      cover: ['coverLiability', 'coverEquipment', 'equipmentAmount'],
      premises: ['premises', 'turnover', 'employees'],
      history: ['claims', 'startDate'],
    };
    setAnswers(Object.fromEntries(keys[route].map((k) => [k, SAMPLE[k]])) as Partial<Answers>);
  };
  return (
    <div className="demo">
      <AnimatePresence>
        {open && (
          <motion.section id="demo-panel" className="demo-panel" aria-labelledby="demo-h" initial={{ opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.3, ease: EASE }}>
            <div className="demo-head">
              <h2 id="demo-h">Demo tools</h2>
              <button type="button" className="icon-btn sm" aria-label="Close demo tools" onClick={() => setOpen(false)}><X size={15} /></button>
            </div>
            <p className="muted">For trying the prototype. Not part of the customer’s journey.</p>
            {fillable && <Btn kind="quiet" className="full" onClick={fill}>Fill this step with Willow Bakery’s answers</Btn>}
            <fieldset className="demo-toggles">
              <legend className="sr-only">Failures to simulate</legend>
              <label><input type="checkbox" checked={s.demo.failQuote} onChange={(e) => setDemo({ failQuote: e.target.checked })} /> Make the next quote fail</label>
              <label><input type="checkbox" checked={s.demo.failRecalc} onChange={(e) => setDemo({ failRecalc: e.target.checked })} /> Make the next price update fail</label>
            </fieldset>
            <label className="demo-sound"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sounds</label>
            <p className="demo-note">To see a declined payment, pay with <code>4000 0000 0000 0002</code>. To resume, close this tab and open the link again.</p>
            <Btn kind="primary" className="full" onClick={() => { reset(); setOpen(false); go('activity', { replace: true }); }}><RotateCcw size={15} aria-hidden /> Reset the demo</Btn>
          </motion.section>
        )}
      </AnimatePresence>
      <button type="button" className="demo-btn" title="Demo tools" aria-expanded={open} aria-controls="demo-panel" onClick={() => setOpen((o) => !o)}>
        <FlaskConical size={15} aria-hidden /> <span className="demo-label">Demo tools</span>
        {(s.demo.failQuote || s.demo.failRecalc) && <span className="demo-armed">failure on</span>}
      </button>
    </div>
  );
}
