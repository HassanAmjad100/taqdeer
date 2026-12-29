/**
 * Everyone walks right. One walks left. Tap any sheep and it turns around too.
 *
 * Every movement is a transform animation handed to the browser once, so it
 * runs off the main thread and stays smooth while the page is busy. No code
 * runs per frame, and the animations are paused while the flock is off screen.
 */
const ODD = 8; // stands in the front lane
const LANES = [
  { bottom: 37, size: 0.5, speed: 13 },
  { bottom: 25, size: 0.78, speed: 20 },
  { bottom: 10, size: 1.12, speed: 29 },
] as const;
const LEGS = ['a', 'b', 'b', 'a'] as const;

const div = (name: string, parent: Element) => {
  const el = document.createElement('div');
  el.className = name;
  parent.append(el);
  return el;
};

export function startFlock(root: HTMLElement): void {
  const herd = root.querySelector('.herd');
  if (!herd || typeof herd.animate !== 'function') return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hint = document.querySelector<HTMLElement>('[data-flock-count]');
  if (hint) hint.textContent = 'Tap a sheep.';

  const count = root.clientWidth < 700 ? 15 : 24;
  let visible = true;

  const flock = Array.from({ length: count }, (_, i) => {
    const lane = i === ODD ? 2 : i % 3;
    const { bottom, size, speed } = LANES[lane]!;
    const wobble = ((i * 37) % 11) / 10;
    // The track is as wide as the whole walk, so moving it by 100% is one crossing.
    const track = div('track', herd);
    track.style.bottom = `calc(${bottom}% + ${(wobble * 7).toFixed(1)}px)`;
    const body = div('sheep', track);
    body.style.setProperty('--size', String(size));
    const beat = lane === 2 ? 1050 : 900;
    const legs = LEGS.map((way, n) => {
      const swing = way === 'a' ? 16 : -16;
      const move = div(`leg l${n}`, body).animate(
        [{ transform: `rotate(${-swing}deg)` }, { transform: `rotate(${swing}deg)` }],
        { duration: beat, easing: 'ease-in-out', direction: 'alternate', iterations: Infinity },
      );
      move.currentTime = wobble * 2 * beat;
      return move;
    });
    div('fleece', body);
    return {
      track, body, legs, lane,
      pace: speed * (1 + wobble * 0.18),
      // Bunched up, the way sheep walk, with a gap behind the group.
      at: i === ODD ? 0.66 : (((i * 0.618 + Math.sin(i * 12.9898) * 0.18) % 1) + 1) % 1 * 0.86,
      left: i === ODD,
      walk: undefined as Animation | undefined,
    };
  });
  type One = (typeof flock)[number];

  const where = (s: One) => {
    const p = s.walk?.effect?.getComputedTiming().progress;
    return p == null ? s.at : s.left ? 1 - p : p;
  };
  const play = (s: One) => [s.walk, ...s.legs].forEach((a) => (visible && !still.matches ? a?.play() : a?.pause()));
  let length = 0; // one crossing in pixels, read once so that starting the herd doesn't re-lay the page 24 times
  const measure = () => { length = flock[0]!.track.clientWidth; };
  const walk = (s: One) => {
    s.walk?.cancel();
    const duration = (length / s.pace) * 1000;
    s.walk = s.track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(100%)' }], { duration, iterations: Infinity, direction: s.left ? 'reverse' : 'normal' });
    s.walk.currentTime = (s.left ? 1 - s.at : s.at) * duration;
    s.body.classList.toggle('odd', s.left);
    s.track.style.zIndex = String(s.lane * 2 + (s.left ? 1 : 0));
    play(s);
  };
  measure();
  flock.forEach((s) => {
    walk(s);
    s.body.addEventListener('pointerdown', () => {
      s.at = where(s);
      s.left = !s.left;
      walk(s);
      const turned = flock.filter((x) => x.left).length;
      if (hint) hint.textContent = turned === count ? 'All of them. Now it is just a herd going left.' : turned === 0 ? 'Back in line.' : `${turned} of ${count} going their own way.`;
    });
  });

  let width = root.clientWidth;
  new ResizeObserver(() => {
    if (root.clientWidth === width) return; // phone address bars change only the height
    width = root.clientWidth;
    measure();
    flock.forEach((s) => { s.at = where(s); walk(s); });
  }).observe(root);
  new IntersectionObserver(([entry]) => { visible = entry!.isIntersecting; flock.forEach(play); }).observe(root);
  still.addEventListener('change', () => flock.forEach(play));
}
