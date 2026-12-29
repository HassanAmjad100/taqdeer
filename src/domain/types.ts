export const STREAMS = ['pre-medical', 'pre-engineering', 'ics', 'icom', 'fa', 'undecided'] as const;
export type Stream = (typeof STREAMS)[number];

export const SUBJECTS = ['Maths', 'Physics', 'Chemistry', 'Biology', 'Computer', 'English'] as const;
export type Subject = (typeof SUBJECTS)[number];

export const TALENTS = ['Numbers', 'Words', 'Drawing', 'Hands-on', 'People', 'Planning'] as const;
export type Talent = (typeof TALENTS)[number];

/** Holland interest codes: realistic, investigative, artistic, social, enterprising, conventional. */
export const TRAITS = ['R', 'I', 'A', 'S', 'E', 'C'] as const;
export type Trait = (typeof TRAITS)[number];

export const FAMILIES = ['Computing', 'Engineering', 'Design', 'Health', 'Science', 'People', 'Society', 'Business', 'Media'] as const;
export type Family = (typeof FAMILIES)[number];

export const ORIGINS = ['me', 'family', 'friends', 'money', 'everyone', 'unsure'] as const;
export type Origin = (typeof ORIGINS)[number];

/** 'open', 'closed', or 'condition' when some universities ask for extra courses. */
export type Door = 'open' | 'closed' | 'condition';

export interface Career {
  slug: string;
  name: string;
  family: Family;
  code: readonly Trait[];
  /** Whether the interest code is O*NET's or our own judgement. */
  codeSource: 'onet' | 'closest' | 'ours';
  subjects: readonly Subject[];
  talents: readonly [Talent, Talent];
  /** Main topic, then an optional second one that counts half. */
  topics: readonly [number, number?];
  doors: Readonly<Record<Stream, Door>>;
  minInter: number;
  /** True where the minimum is our assumption and still needs checking. */
  minAssumed: boolean;
  clinical: boolean;
  fiveYears: boolean;
  degree: string;
  line: string;
  /** One working day, written without naming the job. Used in the blind choice. */
  day: string;
  hard: string;
  tryIt: string;
}

/** Everything a student tells us. It never leaves their browser. */
export interface Answers {
  /** The career they walked in with, when it is one of ours. */
  idea: string | null;
  /** Or their own words for one that isn't. Shown back to them, never scored. */
  ideaText: string | null;
  origin: Origin | null;
  /** Question id to 1..5. */
  interests: Record<string, number>;
  /** Topic numbers, in order of preference. */
  topics: number[];
  talents: Partial<Record<Talent, number>>;
  stream: Stream | null;
  /** Expected Inter percentage. `null` means the student does not know yet. */
  inter: number | null;
  matric: number | null;
  marks: Partial<Record<Subject, number>>;
  clinical: boolean | null;
  fiveYears: boolean | null;
}

export type FigureStatus = 'Official' | 'Calculated' | 'Unofficial' | 'Not found';

export interface Weights {
  matric: number;
  inter: number;
  test: number;
  testName: string | null;
  firstYear?: boolean;
  approximate?: boolean;
}

export interface Programme {
  id: string;
  uni: string;
  name: string;
  unit: string;
  field: string;
  city: 'Lahore' | 'Islamabad';
  careers: string[];
  fee: { first: number | null; second: number | null; year: number | null; status: FigureStatus; source: string | null };
  merit: {
    closing: number | null;
    detail: string | null;
    status: FigureStatus;
    source: string | null;
    formula: string | null;
    weights: Weights | null;
  };
  minimum: string | null;
  test: string | null;
  notes: string | null;
  eligibility: string | null;
  checked: string | null;
}

export interface University {
  slug: string;
  name: string;
  city: 'Lahore' | 'Islamabad';
  kind: 'main' | 'campus' | 'college';
  women: boolean;
  status: 'listed' | 'none' | 'closed';
  statusNote: string | null;
  dates: {
    deadline: string | null;
    text: string | null;
    status: string;
    applyFee: string | null;
    aid: string | null;
    source: string | null;
    checked: string | null;
  } | null;
}
