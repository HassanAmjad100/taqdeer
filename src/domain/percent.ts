export type Percent = { ok: true; value: number | null } | { ok: false; error: string };

/** Students type "85", "85%", "85,5", Urdu digits, or their raw marks out of 1,100. */
export function readPercent(raw: string): Percent {
  const text = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace('٫', '.').replace(/[%٪\s]/g, '').replace(',', '.');
  if (text === '') return { ok: true, value: null };
  if (!/^\d{1,4}(\.\d{0,3})?$/.test(text)) return { ok: false, error: 'Use a number from 0 to 100, like 82.' };
  const value = Number(text);
  if (value > 100) {
    return value <= 1200
      ? { ok: false, error: 'That looks like marks. Enter a percentage: 935 out of 1,100 is 85.' }
      : { ok: false, error: 'Use a number from 0 to 100, like 82.' };
  }
  return { ok: true, value };
}

/** Amounts such as "350,000", "Rs 350000" or "3.5 lakh". */
export function readRupees(raw: string): Percent {
  const text = raw.toLowerCase()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/rs\.?|pkr|[,\s]/g, '');
  if (text === '') return { ok: true, value: null };
  const found = /^(\d{1,9}(?:\.\d{1,3})?)(lakhs?|lacs?|k)?$/.exec(text);
  if (!found) return { ok: false, error: 'Use an amount in rupees, like 350,000 or 3.5 lakh.' };
  const unit = found[2] ? (found[2] === 'k' ? 1_000 : 100_000) : 1;
  const value = Math.round(Number(found[1]) * unit);
  if (value > 20_000_000) return { ok: false, error: 'That is more than any first year in our list. Check the zeros.' };
  return { ok: true, value };
}
