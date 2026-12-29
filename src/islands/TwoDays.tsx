import { useState } from 'preact/hooks';
import { careerBySlug } from '../domain/careers';
import { to } from '../domain/links';

const PAIRS = [['doctor', 'film-and-video-maker'], ['software-engineer', 'teacher'], ['civil-servant', 'physicist-or-space-scientist'], ['lawyer', 'vet']] as const;

/** The landing page's taste of the product: pick a day before you see the job. */
export default function TwoDays() {
  const [pair, setPair] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const days = PAIRS[pair]!.map((slug) => careerBySlug.get(slug)!);
  return (
    <div class="days">
      <div class="days-pair" key={pair}>
        {days.map((career, i) => (
          <button type="button" class={`day ${picked === null ? '' : picked === i ? 'won' : 'lost'}`} aria-pressed={picked === i} onClick={() => setPicked(i)}>
            <span class="day-text">{career.day}</span>
            <span class="day-name" aria-live="polite">{picked === null ? 'I want this day' : career.name}</span>
          </button>
        ))}
      </div>
      <div class="row days-foot">
        {picked === null
          ? <p>Two real kinds of work. We'll tell you which ones after you choose.</p>
          : <>
              <button type="button" class="btn dark" onClick={() => { setPair((pair + 1) % PAIRS.length); setPicked(null); }}>Show me two more</button>
              <a href={to(`/careers/${days[picked]!.slug}/`)}>Read about this one</a>
            </>}
      </div>
    </div>
  );
}
