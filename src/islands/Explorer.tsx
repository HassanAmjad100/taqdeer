import { useEffect, useMemo, useState } from 'preact/hooks';
import { CAREERS, careerBySlug } from '../domain/careers';
import { to } from '../domain/links';
import { checkBudget, likelyCost } from '../domain/money';
import { readPercent, readRupees } from '../domain/percent';
import { MAX_SHORTLIST } from '../state/store';
import { someone } from '../domain/wording';
import { useSession } from '../state/useSession';
import { Cost, Target } from './figures';
import { Loading, NumberField } from './parts';
import { useCatalogue } from './useCatalogue';

const PAGE = 24;
const fold = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, '');
type Sort = 'cost' | 'name';

export default function Explorer() {
  const [session, change] = useSession();
  const { data, failed, retry } = useCatalogue();
  const [career, setCareer] = useState<string | null>(null);
  const [city, setCity] = useState('');
  const [text, setText] = useState('');
  const [hideOver, setHideOver] = useState(false);
  const [sort, setSort] = useState<Sort>('cost');
  const [shown, setShown] = useState(PAGE);
  const [full, setFull] = useState(false);

  // A link such as ?career=vet wins over the saved choice. Anything unknown is ignored.
  useEffect(() => {
    if (!session || career !== null) return;
    const asked = new URLSearchParams(location.search).get('career');
    setCareer(asked && careerBySlug.has(asked) ? asked : session.chosen ?? '');
  }, [session]);
  useEffect(() => setShown(PAGE), [career, city, text, hideOver, sort]);

  const budget = session?.budget ?? null;
  const list = useMemo(() => {
    if (!data || career === null) return [];
    const words = fold(text).split(' ').filter(Boolean);
    return data.programmes
      .filter((p) => !career || p.careers.includes(career))
      .filter((p) => !city || p.city === city)
      .filter((p) => { const hay = fold(`${p.name} ${data.universities.get(p.uni)?.name ?? ''} ${p.uni}`); return words.every((w) => hay.includes(w)); })
      .filter((p) => !hideOver || budget === null || checkBudget(p.fee, budget).kind !== 'over')
      .sort((a, b) => sort === 'name'
        ? (data.universities.get(a.uni)?.name ?? '').localeCompare(data.universities.get(b.uni)?.name ?? '') || a.name.localeCompare(b.name)
        : likelyCost(a.fee) - likelyCost(b.fee) || a.name.localeCompare(b.name));
  }, [data, career, city, text, hideOver, sort, budget]);

  if (failed) return <div class="note stack" role="alert"><p>The programme list didn't load. Check your connection.</p><button type="button" class="btn" onClick={retry}>Try again</button></div>;
  if (!session || !data || career === null) return <Loading />;

  const picked = careerBySlug.get(career);
  const { answers, shortlist } = session;
  const toggle = (id: string) => {
    if (shortlist.includes(id)) { setFull(false); change((s) => ({ ...s, shortlist: s.shortlist.filter((x) => x !== id) })); return; }
    if (shortlist.length >= MAX_SHORTLIST) { setFull(true); return; }
    change((s) => ({ ...s, chosen: s.chosen ?? (career || null), shortlist: [...s.shortlist, id].slice(0, MAX_SHORTLIST) }));
  };

  return (
    <div class="explorer">
      <form class="controls" onSubmit={(e) => e.preventDefault()} role="search">
        <div class="field"><label for="career">Career</label>
          <select id="career" value={career} onChange={(e) => setCareer(e.currentTarget.value)}>
            <option value="">Any career</option>{CAREERS.map((c) => <option value={c.slug}>{c.name}</option>)}
          </select></div>
        <div class="field"><label for="city">City</label>
          <select id="city" value={city} onChange={(e) => setCity(e.currentTarget.value)}><option value="">Both cities</option><option>Lahore</option><option>Islamabad</option></select></div>
        <NumberField id="budget" label="First-year budget, Rs" value={budget} read={readRupees} placeholder="350,000" format={(n) => n.toLocaleString('en-US')} onValue={(v) => change((s) => ({ ...s, budget: v }))} />
        <NumberField id="x-matric" label="Matric, %" value={answers.matric} read={readPercent} placeholder="88" onValue={(v) => change((s) => ({ ...s, answers: { ...s.answers, matric: v } }))} />
        <NumberField id="x-inter" label="Inter, %" value={answers.inter} read={readPercent} placeholder="82" onValue={(v) => change((s) => ({ ...s, answers: { ...s.answers, inter: v } }))} />
        <div class="field"><label for="find">Search</label><input id="find" type="search" maxLength={60} value={text} placeholder="NUST, UET, nursing" onInput={(e) => setText(e.currentTarget.value)} /></div>
      </form>

      <div class="bar">
        <p role="status"><b>{list.length}</b> {list.length === 1 ? 'programme' : 'programmes'}{picked ? ` if you want to become ${someone(picked)}` : ''}</p>
        <div class="row">
          {budget !== null && <label class="check"><input type="checkbox" checked={hideOver} onChange={(e) => setHideOver(e.currentTarget.checked)} /><span>Hide what's over budget</span></label>}
          <label class="sorter"><span>Sort by</span><select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.currentTarget.value as Sort)}><option value="cost">Lowest cost</option><option value="name">University name</option></select></label>
        </div>
      </div>

      {list.length === 0 && (
        <div class="note stack">
          {picked && !data.programmes.some((p) => p.careers.includes(career))
            ? <p>We don't have a programme for {someone(picked)} yet. The usual degree is: {picked.degree}. <a href={to(`/careers/${career}/`)}>Read about this path</a></p>
            : <p>Nothing matches all of that. Try both cities, clear the search, or show programmes over your budget.</p>}
          <button type="button" class="btn line" onClick={() => { setText(''); setCity(''); setHideOver(false); setCareer(''); }}>Clear filters</button>
        </div>
      )}

      <ul class="programmes">
        {list.slice(0, shown).map((p) => {
          const uni = data.universities.get(p.uni);
          const on = shortlist.includes(p.id);
          return (
            <li key={p.id}>
              <div><h3>{p.name}</h3><p><a href={to(`/universities/${p.uni}/`)}>{uni?.name}</a><span class="mute"> · {p.city}{uni?.women ? ' · Women only' : ''}</span></p></div>
              <Cost programme={p} budget={budget} />
              <Target programme={p} matric={answers.matric} inter={answers.inter} />
              <button type="button" class={`btn ${on ? '' : 'line'}`} aria-pressed={on} aria-label={`${on ? 'Remove' : 'Add'} ${p.name}, ${uni?.name}`} onClick={() => toggle(p.id)}>{on ? 'Added' : 'Add to plan'}</button>
            </li>
          );
        })}
      </ul>
      {shown < list.length && <button type="button" class="btn line more" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, list.length - shown)} more</button>}

      {shortlist.length > 0 && (
        <div class="tray" role="region" aria-label="Your plan">
          <p role="status">{full ? `Five is the limit. Remove one from your plan first.` : `${shortlist.length} of ${MAX_SHORTLIST} in your plan`}</p>
          <a class="btn dark" href={to('/plan/')}>Open my plan</a>
        </div>
      )}
    </div>
  );
}
