import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import type { SharedPhoto } from '@/state/PhotosProvider';

// Shared photos (faces already blurred, see services/photoBlur.ts) are uploaded
// to Supabase and shown to everyone right away, with no review step (see the
// photos_without_review migration). Without a backend they stay on this device.
export const UPLOADS_ENABLED = true;

const BUCKET = 'spot-photos';
const RECENT_LIMIT = 20;

/** A photo anyone shared, as listed from Supabase. */
export interface RemotePhoto {
  id: string;
  spotId: string;
  url: string;
  takenAt: string;
  storagePath: string;
}

/** A unique id for a new photo; also its file name and storage path segment. */
export function newPhotoId(spotId: string): string {
  return `${spotId}-${Date.now()}`;
}

/** Where a photo goes in the bucket. Must sit under spots/ (see the photos_without_review migration). */
export function storagePathFor(photo: Pick<SharedPhoto, 'id' | 'spotId'>): string {
  return `spots/${photo.spotId}/${photo.id}.jpg`;
}

/**
 * Uploads a blurred photo: the file to the public bucket, then a `spot_photos`
 * row. Returns the storage path, or null when uploads are off or there's no backend.
 */
export async function uploadSpotPhoto(photo: SharedPhoto): Promise<string | null> {
  if (!UPLOADS_ENABLED || !supabase) return null;
  // Photos saved before blurring existed have no face count; never upload those.
  if (photo.facesBlurred == null) throw new Error('Only blurred photos can be uploaded.');

  const path = storagePathFor(photo);
  // On the web the photo is a data URI; on phones it's a file in the app's folder.
  const bytes =
    Platform.OS === 'web' ? await (await fetch(photo.uri)).arrayBuffer() : await new File(photo.uri).bytes();
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, bytes, { contentType: 'image/jpeg', upsert: false });
  if (uploadError) throw uploadError;

  const { error } = await supabase
    .from('spot_photos')
    .insert({ spot_id: photo.spotId, storage_path: path, taken_at: photo.takenAt, status: 'approved' });
  if (error) throw error;
  return path;
}

/** The newest shared photos of a spot, from everyone. Empty without a backend. */
export async function fetchRecentPhotos(spotId: string): Promise<RemotePhoto[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('spot_photos')
    .select('id, spot_id, storage_path, taken_at, created_at')
    .eq('spot_id', spotId)
    .order('created_at', { ascending: false })
    .limit(RECENT_LIMIT);
  if (error) throw error;
  const bucket = supabase.storage.from(BUCKET);
  return (data ?? []).map((row) => ({
    id: row.id as string,
    spotId: row.spot_id as string,
    storagePath: row.storage_path as string,
    takenAt: (row.taken_at ?? row.created_at) as string,
    url: bucket.getPublicUrl(row.storage_path as string).data.publicUrl,
  }));
}
