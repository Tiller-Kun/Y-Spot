import { useMemo } from 'react';
import type { ImageSourcePropType } from 'react-native';

import { spotPhotos } from '@/data/spotPhotos';
import { useRemotePhotos } from '@/hooks/useRemotePhotos';
import { usePhotos } from '@/state/PhotosProvider';

export interface GalleryPhoto {
  key: string;
  source: ImageSourcePropType;
}

/**
 * Every photo of a spot for the full-screen viewer: the cover first (the first bundled photo, else
 * the spot's photoUrl), then any other bundled photos, then everyone's shared photos and this phone's not-yet-uploaded ones, newest
 * first. Same merge as the photo list on the Select screen.
 */
export function useSpotGallery(spotId: string, photoUrl: string | null): GalleryPhoto[] {
  const remote = useRemotePhotos(spotId);
  const { photosFor } = usePhotos();
  const localPhotos = photosFor(spotId);

  return useMemo(() => {
    const bundled = spotPhotos[spotId] ?? [];
    const cover: GalleryPhoto[] = bundled.length
      ? bundled.map((source, i) => ({ key: i === 0 ? 'cover' : `bundled-${i}`, source }))
      : photoUrl
        ? [{ key: 'cover', source: { uri: photoUrl } }]
        : [];

    const online = new Set(remote.photos.map((p) => p.storagePath));
    const shared = remote.photos.map((p) => ({ key: p.id, uri: p.url, takenAt: p.takenAt }));
    const local = localPhotos
      .filter((p) => !p.storagePath || !online.has(p.storagePath))
      .map((p) => ({ key: p.id, uri: p.uri, takenAt: p.takenAt }));
    const uploads = [...shared, ...local]
      .sort((a, b) => b.takenAt.localeCompare(a.takenAt))
      .map((p) => ({ key: p.key, source: { uri: p.uri } }));

    return [...cover, ...uploads];
  }, [spotId, photoUrl, remote.photos, localPhotos]);
}
