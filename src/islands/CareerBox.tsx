import { useEffect, useRef, useState } from 'preact/hooks';
import { CAREERS } from '../domain/careers';
import { exactCareer, searchCareers } from '../domain/search';
import { FAMILIES, type Career } from '../domain/types';
import { MAX_IDEA } from '../state/store';

interface Props { slug: string | null; text: string | null; onValue: (slug: string | null, text: string | null) => void }

const nameOf = (slug: string | null) => CAREERS.find((c) => c.slug === slug)?.name ?? '';

/** Type a career or pick one. A career we don't have is kept in the student's own words. */
export default function CareerBox({ slug, text, onValue }: Props) {
  const [raw, setRaw] = useState(nameOf(slug) || (text ?? ''));
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState(false); // opening a filled box shows every career, not only itself
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  // Follow a change made in another tab, without fighting the typing.
  useEffect(() => {
    if (document.activeElement !== input.current) setRaw(nameOf(slug) || (text ?? ''));
  }, [slug, text]);

  const typed = raw.trim() !== '';
  const narrowed = filter && typed;
  const options: Career[] = narrowed ? searchCareers(raw) : FAMILIES.flatMap((f) => CAREERS.filter((c) => c.family === f));
  const showing = open && options.length > 0;

  useEffect(() => {
    if (showing && active >= 0) list.current?.querySelector(`#idea-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, showing]);

  const close = () => { setOpen(false); setActive(-1); };
  const choose = (career: Career) => { setRaw(career.name); setFilter(false); close(); onValue(career.slug, null); };
  const type = (next: string) => {
    setRaw(next); setFilter(true); setActive(-1); setOpen(true);
    const match = exactCareer(next);
    onValue(match?.slug ?? null, match ? null : next.trim() || null);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (options.length === 0) return;
      e.preventDefault();
      const down = e.key === 'ArrowDown';
      if (!showing) { setOpen(true); setActive(down ? 0 : options.length - 1); return; }
      setActive((i) => (down ? (i + 1) % options.length : i <= 0 ? options.length - 1 : i - 1));
    } else if (e.key === 'Enter') {
      const pick = showing ? options[active] : undefined;
      if (pick) choose(pick); else close();
    } else if (e.key === 'Escape' && showing) { e.preventDefault(); close(); }
  };

  const option = (c: Career, i: number) => (
    <li key={c.slug} id={`idea-${i}`} role="option" aria-selected={i === active} class={i === active ? 'on' : ''}
      onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(c)}>{c.name}</li>
  );
  let at = 0;

  return (
    <div class="field career-box">
      <label for="idea">The career people have in mind</label>
      <div class="box">
        <input ref={input} id="idea" type="text" role="combobox" aria-expanded={showing} aria-controls="idea-list" aria-autocomplete="list"
          aria-activedescendant={showing && active >= 0 ? `idea-${active}` : undefined} aria-describedby="idea-say"
          autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="done" maxLength={MAX_IDEA} placeholder="Type it, or pick from the list" value={raw}
          onInput={(e) => type(e.currentTarget.value)} onKeyDown={keys} onClick={() => setOpen(true)}
          onBlur={() => { close(); setFilter(false); if (slug) setRaw(nameOf(slug)); }} />
        {typed && <button type="button" class="wipe" aria-label="Clear the career" onPointerDown={(e) => e.preventDefault()} onClick={() => { type(''); input.current?.focus(); }}><span aria-hidden="true">×</span></button>}
        <ul id="idea-list" ref={list} role="listbox" aria-label="Careers" hidden={!showing}>
          {showing && (narrowed ? options.map(option) : FAMILIES.map((f) => (
            <li key={f} role="presentation"><span class="family" id={`fam-${f}`}>{f}</span>
              <ul role="group" aria-labelledby={`fam-${f}`}>{options.filter((c) => c.family === f).map((c) => option(c, at++))}</ul></li>
          )))}
        </ul>
      </div>
      <p class="mute small say" id="idea-say" role="status">
        {!typed ? 'Leave it empty if nobody has said anything.'
          : slug ? `We'll compare ${nameOf(slug)} with your answers.`
          : options.length > 0 && narrowed ? 'Pick one of these, or keep your own words.'
          : "That's not one of our 31 careers yet. We'll keep your words, but we can't score it."}
      </p>
    </div>
  );
}
