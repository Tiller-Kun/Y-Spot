import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { usePersistentState } from '@/hooks/usePersistentState';

/** A spot the user chose to study at, with their own optional ranking and notes. */
export interface StudyVisit {
  spotId: string;
  /** ISO timestamp of the most recent "Study Here". */
  studiedAt: string;
  /** Personal ranking, 1–5. null until the user sets one. */
  rating: number | null;
  notes: string;
}

interface RecentContextValue {
  /** Most recent first. */
  visits: StudyVisit[];
  /** Record "Study Here". Re-studying a spot moves it to the top and keeps its ranking and notes. */
  addVisit: (spotId: string) => void;
  updateVisit: (spotId: string, patch: Partial<Pick<StudyVisit, 'rating' | 'notes'>>) => void;
  removeVisit: (spotId: string) => void;
}

const MAX_VISITS = 20;

const RecentContext = createContext<RecentContextValue | null>(null);

export function RecentProvider({ children }: { children: ReactNode }) {
  const [visits, setVisits] = usePersistentState<StudyVisit[]>('yspot.recentlyStudied', []);

  const value = useMemo<RecentContextValue>(
    () => ({
      visits,
      addVisit: (spotId) =>
        setVisits((prev) => {
          const existing = prev.find((v) => v.spotId === spotId);
          const visit: StudyVisit = {
            spotId,
            studiedAt: new Date().toISOString(),
            rating: existing?.rating ?? null,
            notes: existing?.notes ?? '',
          };
          return [visit, ...prev.filter((v) => v.spotId !== spotId)].slice(0, MAX_VISITS);
        }),
      updateVisit: (spotId, patch) =>
        setVisits((prev) => prev.map((v) => (v.spotId === spotId ? { ...v, ...patch } : v))),
      removeVisit: (spotId) => setVisits((prev) => prev.filter((v) => v.spotId !== spotId)),
    }),
    [visits, setVisits],
  );

  return <RecentContext.Provider value={value}>{children}</RecentContext.Provider>;
}

export function useRecent() {
  const ctx = useContext(RecentContext);
  if (!ctx) throw new Error('useRecent must be used inside AppProviders');
  return ctx;
}
