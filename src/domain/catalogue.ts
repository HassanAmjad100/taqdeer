import type { Programme, University } from './types';

/** The programme list is only downloaded when a page needs it (about 15 KB compressed). */
export type SlimProgramme = Pick<Programme, 'id' | 'uni' | 'name' | 'city' | 'careers' | 'minimum' | 'test' | 'fee' | 'merit'>;
export type SlimUniversity = Pick<University, 'slug' | 'name' | 'city' | 'women' | 'status' | 'dates'>;
export interface Catalogue { programmes: SlimProgramme[]; universities: Map<string, SlimUniversity>; byId: Map<string, SlimProgramme> }

let pending: Promise<Catalogue> | undefined;
export function loadCatalogue(): Promise<Catalogue> {
  pending ??= Promise.all([import('../data/programmes.client.json'), import('../data/universities.client.json')])
    .then(([p, u]) => {
      const programmes = p.default as unknown as SlimProgramme[];
      const universities = u.default as unknown as SlimUniversity[];
      return { programmes, universities: new Map(universities.map((x) => [x.slug, x])), byId: new Map(programmes.map((x) => [x.id, x])) };
    })
    .catch((error: unknown) => { pending = undefined; throw error; }); // let "Try again" really try again
  return pending;
}
