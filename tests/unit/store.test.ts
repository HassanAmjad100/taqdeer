import { describe, expect, it } from 'vitest';
import { emptySession, parseSession } from '../../src/state/store';

describe('reading saved answers', () => {
  it('starts fresh from nothing, junk or the wrong shape', () => {
    for (const raw of [null, '', '{', 'null', '[]', '42', '"x"', '{"answers":7}']) expect(parseSession(raw)).toEqual(emptySession());
  });
  it('drops anything out of range and keeps the rest', () => {
    const s = parseSession(JSON.stringify({
      answers: { inter: 140, matric: 88, stream: 'wizard', idea: '<img src=x onerror=alert(1)>', topics: [1, 1, 99, 'x', 2, 3, 4],
        interests: { r1: 5, r2: 9, nope: 3, __proto__: { r1: 1 } }, marks: { Maths: -3, English: 70 }, clinical: 'yes' },
      budget: 1e12, shortlist: ['a', 'a', '../../x', 'b', 'c', 'd', 'e', 'f'], chosen: 'doctor', finished: 1,
    }));
    expect(s.answers).toMatchObject({ inter: null, matric: 88, stream: null, idea: null, topics: [1, 2, 3], interests: { r1: 5 }, marks: { English: 70 }, clinical: null });
    expect(s).toMatchObject({ budget: null, shortlist: ['a', 'b', 'c', 'd', 'e'], chosen: 'doctor', finished: false });
  });
  it('round-trips a saved session', () => {
    const s = { ...emptySession(), budget: 250000, chosen: 'vet' };
    expect(parseSession(JSON.stringify(s))).toEqual(s);
  });
});
