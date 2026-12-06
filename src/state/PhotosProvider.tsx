import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { usePersistentState } from '@/hooks/usePersistentState';

/** A photo shared from this device. Fields line up with the `spot_photos` table for a later upload. */
export interface SharedPhoto {
  id: string;
  spotId: string;
  /** The blurred copy in the app's own folder. */
  uri: string;
  /** ISO timestamp of when it was shared (`taken_at`). */
  takenAt: string;
  /** Faces blurred on the device. null for photos saved before blurring existed: never upload those. */
  facesBlurred: number | null;
  /** Path in the `spot-photos` bucket once uploaded (`storage_path`); null while it's only on this device. */
  storagePath: string | null;
}

interface PhotosContextValue {
  /** Newest first. */
  photosFor: (spotId: string) => SharedPhoto[];
  addPhoto: (photo: SharedPhoto) => void;
  markUploaded: (id: string, storagePath: string) => void;
}

const PhotosContext = createContext<PhotosContextValue | null>(null);

// Photos shared from this device. Uploading is off for now (see services/photos.ts).
export function PhotosProvider({ children }: { children: ReactNode }) {
  const [stored, setPhotos] = usePersistentState<SharedPhoto[]>('yspot.photos', []);

  const value = useMemo<PhotosContextValue>(() => {
    // Records saved by older versions lack the newer fields.
    const photos = stored.map((p) => ({ ...p, facesBlurred: p.facesBlurred ?? null, storagePath: p.storagePath ?? null }));
    return {
      photosFor: (spotId) =>
        photos.filter((p) => p.spotId === spotId).sort((a, b) => b.takenAt.localeCompare(a.takenAt)),
      addPhoto: (photo) => setPhotos((prev) => [...prev, photo]),
      markUploaded: (id, storagePath) =>
        setPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, storagePath } : p))),
    };
  }, [stored, setPhotos]);

  return <PhotosContext.Provider value={value}>{children}</PhotosContext.Provider>;
}

export function usePhotos() {
  const ctx = useContext(PhotosContext);
  if (!ctx) throw new Error('usePhotos must be used inside AppProviders');
  return ctx;
}
