import { useEffect, useState } from 'preact/hooks';
import { load, subscribe, update, type Session } from './store';

/** `null` until the browser has read its storage, so the server-rendered HTML always matches. */
export function useSession(): [Session | null, (change: (s: Session) => Session) => void] {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    setSession(load());
    return subscribe(setSession);
  }, []);
  return [session, (change) => setSession(update(change))];
}
