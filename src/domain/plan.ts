import type { Programme, University } from './types';
import { rupees, yearCost } from './money';

export interface PlanItem { programme: Programme; university: University }

/** Local date as YYYY-MM-DD. toISOString would give yesterday before 5 am in Pakistan. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const deadlineIn = (iso: string, today: string): number =>
  Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
};

/** Text for WhatsApp. It holds the plan and leaves out marks and budget, since it may be forwarded. */
export function shareText(career: string | null, items: readonly PlanItem[]): string {
  const lines = [career ? `My plan: ${career}` : 'My university plan', ''];
  for (const { programme, university } of items) {
    const cost = yearCost(programme.fee);
    lines.push(`- ${programme.name}, ${university.name}${cost ? ` (${cost.complete ? '' : 'at least '}${rupees(cost.amount)} first year)` : ''}`);
    if (university.dates?.deadline) lines.push(`  Deadline: ${longDate(university.dates.deadline)}`);
  }
  lines.push('', 'Fees and dates can change. Check with the university.');
  return lines.join('\n');
}

const escapeIcs = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
/** RFC 5545 caps a line at 75 bytes; longer ones continue after CRLF and a space. */
const fold = (line: string) => {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const size = new TextEncoder().encode(ch).length;
    if (bytes + size > 74) { out.push(current); current = ' '; bytes = 1; }
    current += ch;
    bytes += size;
  }
  return [...out, current].join('\r\n');
};

export function calendarFile(items: readonly PlanItem[], now: Date): string | null {
  const today = isoDay(now);
  const seen = new Map<string, University>();
  for (const { university } of items) {
    if (university.dates?.deadline && deadlineIn(university.dates.deadline, today) >= 0) seen.set(university.slug, university);
  }
  if (seen.size === 0) return null;
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Taqdeer//Plan//EN'];
  for (const uni of seen.values()) {
    const dates = uni.dates;
    if (!dates?.deadline) continue;
    lines.push(
      'BEGIN:VEVENT', `UID:${uni.slug}-${dates.deadline}@taqdeer`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${dates.deadline.replaceAll('-', '')}`,
      `SUMMARY:${escapeIcs(`${uni.name}: deadline`)}`,
      `DESCRIPTION:${escapeIcs(`${dates.text ?? ''} Confirm on the university's site.`.trim())}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P7D', 'DESCRIPTION:One week left', 'END:VALARM', 'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
