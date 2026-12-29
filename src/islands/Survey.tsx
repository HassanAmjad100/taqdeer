import { useEffect, useRef, useState } from 'preact/hooks';
import { CAREERS } from '../domain/careers';
import { to } from '../domain/links';
import { readPercent } from '../domain/percent';
import { INTEREST_QUESTIONS, ORIGIN_TEXT, STREAM_TEXT, TALENT_TEXT, TOPICS } from '../domain/questions';
import { FAMILIES, ORIGINS, STREAMS, SUBJECTS, TALENTS, type Answers } from '../domain/types';
import { canRemember } from '../state/store';
import { useSession } from '../state/useSession';
import { Loading, NumberField } from './parts';

type Step = { kind: 'idea' | 'topics' | 'talents' | 'school' | 'practical' } | { kind: 'interest'; index: number };
const STEPS: readonly Step[] = [
  { kind: 'idea' },
  ...INTEREST_QUESTIONS.map((_, index) => ({ kind: 'interest', index }) as const),
  { kind: 'topics' }, { kind: 'talents' }, { kind: 'school' }, { kind: 'practical' },
];
const SCALE = ['Not at all', 'A little', "It's okay", 'Quite a bit', 'A lot'] as const;
const LEVEL = ['Weak', 'Below most', 'Average', 'Better than most', 'One of the best'] as const;

/** What still blocks a step, in words, or null when it can be passed. */
function missing(step: Step, a: Answers, unsureInter: boolean): string | null {
  switch (step.kind) {
    case 'idea': return null;
    case 'interest': return a.interests[INTEREST_QUESTIONS[step.index]!.id] ? null : 'Pick one to go on.';
    case 'topics': return a.topics.length === 3 ? null : `Pick ${3 - a.topics.length} more.`;
    case 'talents': return TALENTS.every((t) => a.talents[t]) ? null : 'Rate all six. A guess is fine.';
    case 'school': return !a.stream ? 'Choose what you study.' : a.inter === null && !unsureInter ? 'Add the Inter percentage you expect, or tick "I don\'t know yet".' : null;
    case 'practical': return a.clinical === null || a.fiveYears === null ? 'Answer both questions.' : null;
  }
}

const depth = () => Number((history.state as { depth?: unknown } | null)?.depth) || 0;

export default function Survey() {
  const [session, change] = useSession();
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState(false);
  const [unsure, setUnsure] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moving = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Pick up where they stopped. The phone's back button moves one question back.
  useEffect(() => {
    if (!session || ready) return;
    const fresh = session.answers;
    const started = Object.keys(fresh.interests).length > 0;
    const first = STEPS.findIndex((s) => missing(s, fresh, session.finished) !== null);
    const at = session.finished || !started ? 0 : first === -1 ? STEPS.length - 1 : first;
    setUnsure(session.finished && fresh.inter === null);
    const fromHistory = Number((history.state as { step?: unknown } | null)?.step);
    const begin = Number.isInteger(fromHistory) && fromHistory >= 0 && fromHistory < STEPS.length ? fromHistory : at;
    history.replaceState({ step: begin, depth: depth() }, '');
    setStep(begin);
    setReady(true);
  }, [session]);

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const at = Number((e.state as { step?: unknown } | null)?.step);
      if (Number.isInteger(at) && at >= 0 && at < STEPS.length) { setNudge(null); setStep(at); }
    };
    addEventListener('popstate', onPop);
    return () => { removeEventListener('popstate', onPop); if (moving.current) clearTimeout(moving.current); };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    heading.current?.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }, [step, ready]);

  const current = STEPS[step]!;
  const a = session?.answers;

  const go = (next: number) => { setNudge(null); history.pushState({ step: next, depth: depth() + 1 }, ''); setStep(next); };
  // After a resume there may be no earlier question in the browser's history.
  const back = () => {
    if (depth() > 0) { history.back(); return; }
    setNudge(null);
    history.replaceState({ step: step - 1, depth: 0 }, '');
    setStep(step - 1);
  };
  const advance = () => {
    if (!a) return;
    const problem = missing(current, a, unsure);
    if (problem) { setNudge(problem); return; }
    if (step < STEPS.length - 1) { go(step + 1); return; }
    // Someone can reach the last step with gaps, for example after clearing in another tab.
    const gap = STEPS.findIndex((s) => missing(s, a, unsure) !== null);
    if (gap !== -1) { go(gap); setNudge('You skipped this one.'); return; }
    change((s) => ({ ...s, finished: true }));
    location.assign(to('/paths/'));
  };
  const set = (patch: Partial<Answers>) => { setNudge(null); change((s) => ({ ...s, answers: { ...s.answers, ...patch } })); };

  const rate = (value: number) => {
    if (current.kind !== 'interest' || moving.current) return; // a double tap must not skip a question
    const id = INTEREST_QUESTIONS[current.index]!.id;
    change((s) => ({ ...s, answers: { ...s.answers, interests: { ...s.answers.interests, [id]: value } } }));
    setNudge(null);
    moving.current = setTimeout(() => { moving.current = null; go(step + 1); }, 260);
  };
  useEffect(() => {
    if (current.kind !== 'interest') return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      if (/^[1-5]$/.test(e.key)) rate(Number(e.key));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  if (!session || !a || !ready) return <Loading />;
  const done = Math.round((step / STEPS.length) * 100);
  const title = (text: string) => <h1 class="ask" ref={heading} tabIndex={-1}>{text}</h1>;

  return (
    <div class="survey">
      <div class="walk" role="progressbar" aria-label="Survey progress" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-valuetext={`Question ${step + 1} of ${STEPS.length}`}>
        <span class="walked" style={{ transform: `scaleX(${done / 100})` }} />
        <span class="walker" style={{ left: `${done}%` }} />
      </div>
      {!canRemember() && <p class="note" role="alert">Your browser is blocking storage, so your answers would be lost on the next page. Leave private browsing, or allow site data, then reload.</p>}

      <div class="step" key={step}>
        {current.kind === 'idea' && <>
          {title('What does everyone say you should become?')}
          <p class="lead">Put their answer here, or yours if you have one. We'll set it aside and compare it with you at the end.</p>
          <div class="narrow stack">
            <div class="field">
              <label for="idea">The career people have in mind</label>
              <select id="idea" value={a.idea ?? ''} onChange={(e) => set({ idea: e.currentTarget.value || null, ...(e.currentTarget.value ? {} : { origin: null }) })}>
                <option value="">Nothing in particular</option>
                {FAMILIES.map((f) => <optgroup label={f}>{CAREERS.filter((c) => c.family === f).map((c) => <option value={c.slug}>{c.name}</option>)}</optgroup>)}
              </select>
            </div>
            {a.idea && (
              <fieldset class="stack">
                <legend><b>Where did that idea come from?</b></legend>
                <div class="pills">{ORIGINS.map((o) => (
                  <label class="pill"><input type="radio" name="origin" checked={a.origin === o} onChange={() => set({ origin: o })} /><span>{ORIGIN_TEXT[o]}</span></label>
                ))}</div>
              </fieldset>
            )}
          </div>
        </>}

        {current.kind === 'interest' && <>
          <p class="mute">Would you enjoy this? Forget marks, and forget who is watching.</p>
          {title(INTEREST_QUESTIONS[current.index]!.text)}
          <div class="scale" role="group" aria-label="How much would you enjoy it?">
            {SCALE.map((label, i) => (
              <button type="button" aria-pressed={a.interests[INTEREST_QUESTIONS[current.index]!.id] === i + 1} onClick={() => rate(i + 1)}>
                <span class={`dot d${i + 1}`} aria-hidden="true" /><span>{label}</span>
              </button>
            ))}
          </div>
          <p class="mute small keys">On a keyboard, press 1 to 5.</p>
        </>}

        {current.kind === 'topics' && <>
          {title('Pick three things you like, best first')}
          <p class="lead">What do you read, watch or talk about when nobody set it as homework?</p>
          <div class="topics">
            {TOPICS.map((text, i) => {
              const at = a.topics.indexOf(i + 1);
              return (
                <button type="button" aria-pressed={at >= 0} disabled={at < 0 && a.topics.length === 3}
                  onClick={() => set({ topics: at >= 0 ? a.topics.filter((t) => t !== i + 1) : [...a.topics, i + 1] })}>
                  <span>{text}</span>{at >= 0 && <b>{['First', 'Second', 'Third'][at]}</b>}
                </button>
              );
            })}
          </div>
          {a.topics.length === 3 && <p class="mute small">Tap one again to change it.</p>}
        </>}

        {current.kind === 'talents' && <>
          {title('Compared with your class, how good are you at these?')}
          <p class="lead">Nobody else sees this, so there's no need to be modest or to show off.</p>
          <div class="talents">
            {TALENTS.map((t) => (
              <fieldset>
                <legend>{TALENT_TEXT[t]}</legend>
                <div class="five">{LEVEL.map((label, i) => (
                  <label><input type="radio" name={`t-${t}`} checked={a.talents[t] === i + 1} onChange={() => set({ talents: { ...a.talents, [t]: i + 1 } })} /><span>{label}</span></label>
                ))}</div>
              </fieldset>
            ))}
          </div>
        </>}

        {current.kind === 'school' && <>
          {title('Now the school part')}
          <p class="lead">Marks are a fifth of the match. They also decide which degrees will take you.</p>
          <div class="stack school">
            <fieldset class="stack">
              <legend><b>What are you studying in 11th or 12th?</b> <span class="mute">O and A level students can pick the closest.</span></legend>
              <div class="pills">{STREAMS.map((s) => (
                <label class="pill"><input type="radio" name="stream" checked={a.stream === s} onChange={() => set({ stream: s })} /><span>{STREAM_TEXT[s]}</span></label>
              ))}</div>
            </fieldset>
            <div class="grid3">
              <NumberField id="matric" label="Matric result, %" value={a.matric} read={readPercent} onValue={(v) => set({ matric: v })} placeholder="88" hint="Optional. Used for entry test targets." />
              <div class="stack tight">
                <NumberField key={unsure ? 'off' : 'on'} id="inter" label="Inter result you expect, %" value={a.inter} read={readPercent} disabled={unsure} onValue={(v) => set({ inter: v })} placeholder="82" />
                <label class="check"><input type="checkbox" checked={unsure} onChange={(e) => { const on = e.currentTarget.checked; setUnsure(on); set(on ? { inter: null } : {}); }} /><span>I don't know yet</span></label>
              </div>
            </div>
            <fieldset>
              <legend><b>Your latest marks, %</b> <span class="mute">Leave blank what you don't study.</span></legend>
              <div class="grid3">
                {SUBJECTS.map((s) => (
                  <NumberField id={`m-${s}`} label={s} value={a.marks[s] ?? null} read={readPercent}
                    onValue={(v) => { setNudge(null); change((x) => { const marks = { ...x.answers.marks }; if (v === null) delete marks[s]; else marks[s] = v; return { ...x, answers: { ...x.answers, marks } }; }); }} />
                ))}
              </div>
            </fieldset>
          </div>
        </>}

        {current.kind === 'practical' && <>
          {title('Last two')}
          <div class="stack yesno">
            {([['clinical', 'Could you work around blood, illness or surgery every day?'], ['fiveYears', 'Are you fine with a degree that takes five years?']] as const).map(([key, text]) => (
              <fieldset>
                <legend>{text}</legend>
                <div class="pills">{[true, false].map((v) => (
                  <label class="pill"><input type="radio" name={key} checked={a[key] === v} onChange={() => set({ [key]: v })} /><span>{v ? 'Yes' : 'No'}</span></label>
                ))}</div>
              </fieldset>
            ))}
          </div>
        </>}
      </div>

      <div class="survey-foot">
        {step > 0 ? <button type="button" class="btn line" onClick={back}>Back</button> : <span />}
        <p class="error" role="status">{nudge}</p>
        <button type="button" class="btn" onClick={advance}>{step === STEPS.length - 1 ? 'Show my paths' : current.kind === 'idea' && !a.idea ? 'No idea yet, go on' : 'Next'}</button>
      </div>
      {session.finished && <p class="small"><a href={to('/paths/')}>Go back to my paths</a></p>}
    </div>
  );
}
