import { useCallback, useEffect, useState } from 'preact/hooks';
import { loadCatalogue, type Catalogue } from '../domain/catalogue';

export function useCatalogue(): { data: Catalogue | null; failed: boolean; retry: () => void } {
  const [data, setData] = useState<Catalogue | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchIt = useCallback(() => {
    setFailed(false);
    loadCatalogue().then(setData, () => setFailed(true));
  }, []);
  useEffect(fetchIt, []);
  return { data, failed, retry: fetchIt };
}
