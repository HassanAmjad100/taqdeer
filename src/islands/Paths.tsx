import { useMemo, useRef, useState } from 'preact/hooks';
import { to } from '../domain/links';
import { ORIGIN_TEXT } from '../domain/questions';
import { cautionsFor, closedText, herdCheck, reasonsFor, type HerdCheck } from '../domain/reasons';
import { match, type Fit } from '../domain/scoring';
import { nextMatch, winner } from '../domain/tournament';
import type { Answers } from '../domain/types';
import { someone } from '../domain/wording';
import { useSession } from '../state/useSession';
import { Loading, Meter } from './parts';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four'];
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;

function herdWords({ verdict, fit, place, openCount }: HerdCheck, answers: Answers): { title: string; body: string } {
  const name = fit.career.name.replace(/\s*\(.*?\)/, '');
  const own = answers.origin === 'me';
  switch (verdict) {
    case 'top': return own
      ? { title: 'Your own idea holds up.', body: 'You came to it yourself, and what you told us you enjoy agrees.' }
      : { title: `${name} suits you too.`, body: "The idea may have started with someone else, but your answers agree with it. If you choose it, choose it because you'd like the work." };
    case 'open': return { title: `You could be ${someone(fit.career)}, but it isn't your closest match.`, body: `It came ${ordinal(place)} of the ${openCount} paths open to you. The ones below fit what you enjoy better.` };
    case 'low': return { title: `Your answers don't point to ${someone(fit.career)}.`, body: `It came ${ordinal(place)} of the ${openCount} paths open to you. We could be wrong, so test it before you decide. ${fit.career.tryIt}` };
    case 'closed': return { title: `Becoming ${someone(fit.career)} isn't open to you right now.`, body: closedText(fit) };
  }
}

function BlindChoice({ shortlist, onChoose }: { shortlist: Fit[]; onChoose: (slug: string) => void }) {
  const [open, setOpen] = useState(false);
  const [picks, setPicks] = useState<number[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const match = nextMatch(shortlist, picks);
  const won = winner(shortlist, picks);
  if (shortlist.length < 2) return null;
  return (
    <section class="blind" ref={box}>
      <h2>Still can't choose?</h2>
      {!open && <>
        <p>Compare the working days without the job titles. A title can impress people, but you have to live the day.</p>
        <button type="button" class="btn dark" onClick={() => setOpen(true)}>Hide the titles</button>
      </>}
      {open && match && <>
        <p role="status">Round {picks.length + 1} of {shortlist.length - 1}. Which day would you rather have?</p>
        <div class="blind-pair">
          {[match.champion, match.challenger].map((i) => (
            <button type="button" key={`${picks.length}-${i}`} onClick={() => setPicks([...picks, i])}>
              <span>{shortlist[i]!.career.day}</span><b>I want this day</b>
            </button>
          ))}
        </div>
      </>}
      {open && won && <div role="status" class="stack">
        <p>You kept choosing the day of:</p>
        <p class="display won-name">{won.career.name}</p>
        <div class="row">
          <button type="button" class="btn dark" onClick={() => onChoose(won.career.slug)}>Go with this one</button>
          <button type="button" class="text-btn" onClick={() => setPicks([])}>Do it again</button>
        </div>
      </div>}
    </section>
  );
}

export default function Paths() {
  const [session, change] = useSession();
  const answers = session?.answers;
  const result = useMemo(() => (answers ? match(answers) : null), [answers]);
  if (!session || !answers || !result) return <Loading />;

  if (!session.finished) {
    return (
      <div class="stack empty">
        <h1>Nothing to show yet</h1>
        <p class="lead">Your paths come from your answers, and this browser doesn't have a finished set.</p>
        <a class="btn big" href={to('/start/')}>{Object.keys(answers.interests).length ? 'Finish the questions' : 'Answer the questions'}</a>
      </div>
    );
  }

  const herd = herdCheck(answers, result);
  const words = herd && herdWords(herd, answers);
  const choose = (slug: string) => {
    change((s) => ({ ...s, chosen: slug }));
    location.assign(to(`/universities/?career=${slug}`));
  };
  const { shortlist, missed, clarity } = result;

  if (shortlist.length === 0) {
    return (
      <div class="stack empty">
        <h1>No degree on our list is open at {answers.inter}%</h1>
        <p class="lead">Every degree here asks for at least 45% in Inter. That's a door you can still open.</p>
        <ul class="stack plain">
          <li>Ask your board about improvement exams. They let you sit papers again for better marks.</li>
          <li>Look at two-year associate degrees and diplomas. Many lead into a BS later.</li>
          <li>Ask Allama Iqbal Open University, which lists a pass in Inter for several degrees.</li>
        </ul>
        <div class="row"><a class="btn" href={to('/start/')}>Change my answers</a><a href={to('/universities/allama-iqbal-open-university/')}>See Allama Iqbal Open University</a></div>
      </div>
    );
  }

  return (
    <div class="paths">
      <header class="stack">
        <h1>{COUNT[shortlist.length]} {shortlist.length === 1 ? 'path' : 'paths'} worth a serious look</h1>
        {clarity === 'flat' && <p class="note">You gave nearly the same answer to everything you'd enjoy, so treat these as weak guesses. <a href={to('/start/')}>Go through the questions again</a> and use the whole scale.</p>}
        {clarity === 'close' && <p class="lead">The first two are almost tied, so read both before you lean one way.</p>}
      </header>

      {words && herd && (
        <section class={`herd-check ${herd.verdict}`}>
          <div class="stack">
            <p>You walked in with <b>{herd.fit.career.name}</b>{answers.origin ? <> and said "{ORIGIN_TEXT[answers.origin]}"</> : null}.</p>
            <h2>{words.title}</h2>
            <p>{words.body}</p>
          </div>
          <div class="herd-bars">
            <Meter tone="love" label="You'd enjoy it" value={herd.fit.love} />
            <Meter tone="strength" label="You're good at it" value={herd.fit.strength} />
          </div>
        </section>
      )}

      {!herd && answers.ideaText && (
        <section class="herd-check unknown">
          <div class="stack">
            <p>You walked in with <b>{answers.ideaText}</b>{answers.origin ? <> and said "{ORIGIN_TEXT[answers.origin]}"</> : null}.</p>
            <h2>That one isn't on our list yet.</h2>
            <p>We cover 31 careers so far, so we can't say how it compares with the ones below. If you're drawn to it, talk to someone who does it before you rule it in or out.</p>
          </div>
        </section>
      )}

      <ol class="path-list">
        {shortlist.map((fit) => {
          const { career } = fit;
          const reasons = reasonsFor(fit, answers);
          const cautions = cautionsFor(fit, answers);
          return (
            <li key={career.slug} class={session.chosen === career.slug ? 'chosen' : ''}>
              <div class="stack">
                <h2>{career.name}</h2>
                <p class="lead">{career.line}</p>
                <div class="bars">
                  <Meter tone="love" label="You'd enjoy it" value={fit.love} />
                  <Meter tone="strength" label="You're good at it" value={fit.strength} />
                </div>
                <div class="row">
                  <button type="button" class="btn" onClick={() => choose(career.slug)}>{session.chosen === career.slug ? 'See universities' : 'Choose this'}</button>
                  <a href={to(`/careers/${career.slug}/`)}>What the work is like</a>
                </div>
              </div>
              <div class="stack why">
                <h3>Why it's here</h3>
                {reasons.length ? <ul>{reasons.map((r) => <li>{r}</li>)}</ul> : <p>Nothing stands out. It scored a little better than the rest across all your answers.</p>}
                <h3>Before you decide</h3>
                <ul>{cautions.map((c) => <li>{c}</li>)}<li>{career.hard}</li></ul>
              </div>
            </li>
          );
        })}
      </ol>

      <BlindChoice shortlist={shortlist} onChoose={choose} />

      {missed.length > 0 && (
        <section class="stack missed">
          <h2>You'd probably like {missed.length === 1 ? 'this' : 'these'}, but there's a catch</h2>
          <ul>{missed.map((fit) => <li key={fit.career.slug}><h3><a href={to(`/careers/${fit.career.slug}/`)}>{fit.career.name}</a></h3><p class="mute">{closedText(fit)}</p></li>)}</ul>
          <p class="small mute">Changing group in 11th, or taking extra subjects, sometimes opens these. Ask your college before the registration date.</p>
        </section>
      )}

      <footer class="stack paths-foot">
        <p class="mute">These rules are our own judgement and haven't been tested on many students yet. The two scores compare careers for you. They don't measure you against anyone else.</p>
        <p><a href={to('/start/')}>Change my answers</a></p>
      </footer>
    </div>
  );
}
