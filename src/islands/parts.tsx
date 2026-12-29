import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Percent } from '../domain/percent';

interface NumberFieldProps {
  id: string; label: ComponentChildren; value: number | null; read: (raw: string) => Percent;
  onValue: (v: number | null) => void; placeholder?: string; hint?: string; disabled?: boolean; format?: (n: number) => string;
}

/** Keeps what the student typed on screen and passes on only values that make sense. */
export function NumberField({ id, label, value, read, onValue, placeholder, hint, disabled, format = String }: NumberFieldProps) {
  const [raw, setRaw] = useState(value === null ? '' : format(value));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // Follow changes made elsewhere (another tab, "clear") without fighting the typing.
    const now = read(raw);
    if (!(now.ok && now.value === value) && !error) setRaw(value === null ? '' : format(value));
  }, [value]);
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id} type="text" inputMode="decimal" autocomplete="off" maxLength={14} value={raw} placeholder={placeholder} disabled={disabled}
        aria-invalid={error !== null} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        onInput={(e) => {
          const next = e.currentTarget.value;
          setRaw(next);
          const result = read(next);
          setError(result.ok ? null : result.error);
          onValue(result.ok ? result.value : null);
        }}
      />
      {error ? <span class="error small" id={`${id}-e`} role="alert">{error}</span> : hint ? <span class="mute small" id={`${id}-h`}>{hint}</span> : null}
    </div>
  );
}

export const Loading = () => <p class="mute loading" role="status">Loading…</p>;

export function Meter({ label, value, tone }: { label: string; value: number; tone: 'love' | 'strength' }) {
  const whole = Math.round(value);
  return (
    <div class={`meter ${tone}`}>
      <span>{label}</span>
      <span class="track" aria-hidden="true"><span class="fill" style={{ width: `${whole}%` }} /></span>
      <b>{whole}</b>
    </div>
  );
}
