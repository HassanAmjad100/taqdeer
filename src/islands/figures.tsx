import type { SlimProgramme } from '../domain/catalogue';
import { targetFor } from '../domain/merit';
import { checkBudget, rupees } from '../domain/money';

const SOURCE = {
  Official: "From the university's own page",
  Calculated: "Added up from the university's own charges",
  Unofficial: 'From another site, or an older year',
  'Not found': '',
} as const;

export function Cost({ programme, budget }: { programme: SlimProgramme; budget: number | null }) {
  const check = checkBudget(programme.fee, budget);
  const source = SOURCE[programme.fee.status];
  switch (check.kind) {
    case 'unknown': return <p class="cost"><b>Fee not found</b><span class="mute">Ask the admissions office</span></p>;
    case 'within': return <p class="cost"><b>{rupees(check.year)}</b><span class="mute">first year. {source}</span>{budget !== null && <span class="tag mint">Fits your budget</span>}</p>;
    case 'partial': return <p class="cost"><b>At least {rupees(check.atLeast)}</b><span class="mute">{programme.fee.second === null ? 'One semester only, so the full year costs more.' : 'Two semesters, before admission charges.'} {source}</span></p>;
    case 'over': return <p class="cost"><b>{rupees(check.atLeast)}{programme.fee.year === null ? ' or more' : ''}</b><span class="mute">first year. {source}</span><span class="tag coral">{rupees(check.by)} over</span></p>;
  }
}

export function Target({ programme, matric, inter }: { programme: SlimProgramme; matric: number | null; inter: number | null }) {
  const { merit } = programme;
  const t = targetFor(merit, matric, inter);
  const closing = merit.closing === null ? null : <span class="mute">Closed at {merit.closing}% ({merit.detail ?? 'last list found'}){merit.status === 'Unofficial' ? ', unofficial figure' : ''}</span>;
  const year = 'firstYear' in t && t.firstYear ? ' It counts first-year marks, so use your 11th result.' : '';
  switch (t.kind) {
    case 'unknown': return t.why === 'position'
      ? <p class="target"><b>Ranks by position</b><span class="mute">{merit.detail}</span></p>
      : t.why === 'closing'
        ? <p class="target"><b>Closing merit not found</b><span class="mute">{programme.minimum ? `Minimum: ${programme.minimum}` : 'Ask the admissions office'}</span></p>
        : <p class="target"><b>Formula not confirmed</b>{closing}</p>;
    case 'needMarks': return <p class="target"><b>Add your marks above</b>{closing}</p>;
    case 'score': return <p class="target"><b>You'd need {t.approximate ? 'about ' : ''}{t.needed}% in the {t.test}</b>{closing}{year && <span class="mute">{year}</span>}</p>;
    case 'beyond': return <p class="target"><b>Out of reach on last year's merit</b><span class="mute">Full marks in the {t.test} would give you {t.best.toFixed(1)}%.{year}</span>{closing}</p>;
    case 'cleared': return <p class="target"><b>Your marks alone reach it</b><span class="mute">You still have to sit the {t.test}.{year}</span>{closing}</p>;
    case 'marksOnly': return <p class="target"><b>{t.gap <= 0 ? `You're ${Math.abs(t.gap).toFixed(1)} points above it` : `You're ${t.gap.toFixed(1)} points short`}</b><span class="mute">No entry test in this formula.{year}</span>{closing}</p>;
  }
}
