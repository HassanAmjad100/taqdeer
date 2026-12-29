import { useEffect, useMemo, useState } from 'preact/hooks';
import { careerBySlug } from '../domain/careers';
import { to } from '../domain/links';
import { calendarFile, deadlineIn, isoDay, longDate, shareText, type PlanItem } from '../domain/plan';
import { someone } from '../domain/wording';
import { useSession } from '../state/useSession';
import { Cost, Target } from './figures';
import { Loading } from './parts';
import { useCatalogue } from './useCatalogue';

const QUESTIONS = [
  'What do your graduates from this programme do in their first year?',
  'How much did fees go up each year for the current final-year students?',
  'Is the degree accredited by the council for this field?',
  'What aid can I apply for before I pay the first fee?',
  'Can I talk to a second-year student?',
];

export default function Plan() {
  const [session, change] = useSession();
  const { data, failed, retry } = useCatalogue();
  const [today, setToday] = useState('');
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  useEffect(() => setToday(isoDay(new Date())), []);

  const items = useMemo<PlanItem[]>(() => {
    if (!session || !data) return [];
    // A programme can disappear between seasons, so unknown ids are skipped.
    return session.shortlist.flatMap((id) => {
      const programme = data.byId.get(id);
      const university = programme && data.universities.get(programme.uni);
      return programme && university ? [{ programme, university } as unknown as PlanItem] : [];
    });
  }, [session, data]);

  if (failed) return <div class="note stack" role="alert"><p>Your plan is safe, but the programme list didn't load. Check your connection.</p><button type="button" class="btn" onClick={retry}>Try again</button></div>;
  if (!session || !data || !today) return <Loading />;

  const career = session.chosen ? careerBySlug.get(session.chosen) : undefined;
  if (items.length === 0) {
    return (
      <div class="stack empty">
        <h1>{career ? `To become ${someone(career)}, pick a place` : 'Your plan is empty'}</h1>
        <p class="lead">{career ? 'Pick up to five programmes: one you would love to get into, a few that look realistic, and one you could count on.' : 'Start with the questions, or go straight to the universities if you know what you want.'}</p>
        <div class="row">
          <a class="btn big" href={to(career ? `/universities/?career=${career.slug}` : '/start/')}>{career ? 'Choose universities' : 'Find my path'}</a>
          {!career && <a href={to('/universities/')}>Browse universities</a>}
        </div>
      </div>
    );
  }

  const text = shareText(career?.name ?? null, items);
  const calendar = calendarFile(items, new Date());
  const tests = [...new Set(items.flatMap((i) => (i.programme.test ? [i.programme.test] : [])))];
  const tasks = [
    { id: 'cards', text: 'Matric certificate and Inter result card, with attested copies' },
    { id: 'id', text: 'CNIC or B-Form, and a parent\'s CNIC' },
    { id: 'domicile', text: 'Domicile certificate' },
    { id: 'photos', text: 'Passport-size photos' },
    ...tests.map((t) => ({ id: `test-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60)}`, text: `Check the date and register for: ${t}` })),
    { id: 'aid', text: 'Ask each university about need-based aid. Forms are often due with the application' },
    { id: 'try', text: career ? `Try the work first. ${career.tryIt}` : 'Spend a day with someone who does this work' },
  ];
  const download = () => {
    if (!calendar) return;
    const url = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'taqdeer-deadlines.ics' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied('yes'); } catch { setCopied('failed'); }
  };

  return (
    <div class="plan">
      <header class="stack">
        <h1>{career ? `Your plan to become ${someone(career)}` : 'Your plan'}</h1>
        <div class="row no-print">
          <button type="button" class="btn" onClick={() => print()}>Print or save as PDF</button>
          <a class="btn line" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a>
          <button type="button" class="btn line" onClick={copy}>{copied === 'yes' ? 'Copied' : 'Copy as text'}</button>
          {calendar && <button type="button" class="btn line" onClick={download}>Add deadlines to calendar</button>}
        </div>
        <p class="mute small no-print" role="status">{copied === 'failed' ? "Your browser didn't allow copying. Use Print or WhatsApp." : "What you send or copy leaves out your marks and budget."}</p>
      </header>

      <ol class="picks">
        {items.map(({ programme: p, university: u }) => {
          const deadline = u.dates?.deadline ?? null;
          const left = deadline ? deadlineIn(deadline, today) : null;
          return (
            <li key={p.id}>
              <div class="stack">
                <h2>{p.name}</h2>
                <p><a href={to(`/universities/${u.slug}/`)}>{u.name}</a><span class="mute"> · {u.city}</span></p>
                {deadline && left !== null && left >= 0 && <p><span class="tag coral">{left === 0 ? 'Deadline is today' : `${left} ${left === 1 ? 'day' : 'days'} left`}</span> {longDate(deadline)}</p>}
                {deadline && left !== null && left < 0 && <p><span class="tag">Closed on {longDate(deadline)}</span></p>}
                <p class="mute">{u.dates?.text ?? "We haven't found this university's dates. Check its admissions page."}</p>
                <button type="button" class="text-btn no-print" onClick={() => change((s) => ({ ...s, shortlist: s.shortlist.filter((x) => x !== p.id) }))}>Remove<span class="sr"> {p.name}, {u.name}</span></button>
              </div>
              <div class="stack">
                <Target programme={p as never} matric={session.answers.matric} inter={session.answers.inter} />
                <Cost programme={p as never} budget={session.budget} />
                {u.dates?.aid && <p class="aid"><b>Aid</b><span class="mute">{u.dates.aid}</span></p>}
              </div>
            </li>
          );
        })}
      </ol>
      {items.length < 3 && <p class="note no-print">{items.length === 1 ? 'One place is a risk.' : 'Two is a start.'} <a href={to('/universities/')}>Add a safer option</a>, somewhere that closed well below your marks last year.</p>}

      <div class="plan-two">
        <section class="stack">
          <h2>Get ready</h2>
          <ul class="tasks">{tasks.map((t) => (
            <li><label class="check"><input type="checkbox" checked={session.done.includes(t.id)} onChange={(e) => { const on = e.currentTarget.checked; change((s) => ({ ...s, done: on ? [...new Set([...s.done, t.id])] : s.done.filter((x) => x !== t.id) })); }} /><span>{t.text}</span></label></li>
          ))}</ul>
        </section>
        <section class="stack">
          <h2>Ask them this</h2>
          <ul class="stack plain">{QUESTIONS.map((q) => <li>{q}</li>)}</ul>
        </section>
      </div>
      <p class="mute small">Closing merits are from past lists and change every year. Confirm fees, dates and documents with each university before you pay for anything.</p>
    </div>
  );
}
