import { useCallback, useEffect, useState } from 'react';

import { fetchRecentPhotos, type RemotePhoto } from '@/services/photos';

/** Everyone's recent photos of a spot, from Supabase. `reload` fetches again (after sharing, or on demand). */
export function useRemotePhotos(spotId: string | undefined) {
  const [photos, setPhotos] = useState<RemotePhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!spotId) return;
    let cancelled = false;
    fetchRecentPhotos(spotId)
      .then((list) => {
        if (cancelled) return;
        setPhotos(list);
        setFailed(false);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [spotId, attempt]);

  const reload = useCallback(() => {
    setLoading(true);
    setAttempt((n) => n + 1);
  }, []);

  return { photos, loading, failed, reload };
}
