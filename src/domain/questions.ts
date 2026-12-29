import type { Origin, Stream, Talent, Trait } from './types';

export const INTEREST_QUESTIONS: readonly { id: string; trait: Trait; text: string }[] = [
  { id: 'r1', trait: 'R', text: 'Fix something broken at home, like a fan, a bike or a plug' },
  { id: 'i1', trait: 'I', text: 'Find out why something happens, even when no one asked me to' },
  { id: 'a1', trait: 'A', text: 'Draw, write stories, make music or edit videos' },
  { id: 's1', trait: 'S', text: 'Explain a topic to a classmate until they get it' },
  { id: 'e1', trait: 'E', text: 'Lead a team or run an event at school' },
  { id: 'c1', trait: 'C', text: 'Keep accounts, notes or lists in good order' },
  { id: 'r2', trait: 'R', text: 'Build or put together something with my hands' },
  { id: 'i2', trait: 'I', text: 'Stay with a hard maths or science problem until I solve it' },
  { id: 'a2', trait: 'A', text: 'Make something in my own style when I could just copy a sample' },
  { id: 's2', trait: 'S', text: "Listen to a friend's problem and help them through it" },
  { id: 'e2', trait: 'E', text: 'Sell something, or win people over to my idea' },
  { id: 'c2', trait: 'C', text: 'Follow clear steps and check the details for mistakes' },
];

/** Index + 1 is the topic number used in careers.ts. */
export const TOPICS = [
  'Machines, cars and electronics', 'Apps, games and computers', 'Health and the human body', 'Animals and plants',
  'Buildings, homes and cities', 'Money and running a business', 'Law, politics and current affairs',
  'Art, fashion and design', 'Stories, writing and languages', 'Videos, films and social media',
  'Space, physics and nature', 'Teaching and helping people',
] as const;

export const TALENT_TEXT: Record<Talent, string> = {
  Numbers: 'Working with numbers',
  Words: 'Speaking or writing well',
  Drawing: 'Drawing, or noticing how things look',
  'Hands-on': 'Making or repairing things by hand',
  People: 'Getting along with people and understanding them',
  Planning: 'Planning work and getting others to do their part',
};

export const STREAM_TEXT: Record<Stream, string> = {
  'pre-medical': 'Pre-Medical', 'pre-engineering': 'Pre-Engineering', ics: 'ICS', icom: 'ICom', fa: 'FA', undecided: 'Not chosen yet',
};

export const ORIGIN_TEXT: Record<Origin, string> = {
  me: 'I came to it myself',
  family: 'My family wants it for me',
  friends: 'My friends are choosing it',
  money: 'I heard it pays well',
  everyone: 'It is what good students do',
  unsure: "I'm not sure any more",
};
