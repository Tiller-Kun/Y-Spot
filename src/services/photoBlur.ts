import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import { blurFacesOnDevice, canBlurOnDevice } from './faceBlur';
import { blurFacesWithFloutage } from './floutage';
import { PhotoBlurError, type BlurResult } from './photoBlurTypes';

export { PhotoBlurError } from './photoBlurTypes';

// Every shared photo has its faces blurred before it's saved; the original is never kept.
// 1. Re-encode the picked photo upright (bakes in EXIF rotation) and cap its size.
// 2. Blur faces: on the phone (app builds), or with the Floutage API as a test fallback.
// 3. Save only the blurred copy. Any failure throws, so nothing is saved (fail closed).

/**
 * Lets Expo Go and the web preview blur through the Floutage API, which sends the
 * photo to an outside service (about 10 free images a day). On in development only,
 * so release builds always blur on the phone.
 */
export const API_BLUR_FALLBACK = __DEV__;

/** Longest side of the saved photo. Big enough to spot small faces, well under the 5 MB bucket limit. */
const MAX_SIDE = 2048;

export type BlurMethod = 'device' | 'api';

/** How photos get blurred here, or null when they can't be (then sharing is off). */
export function blurMethod(): BlurMethod | null {
  if (canBlurOnDevice()) return 'device';
  if (API_BLUR_FALLBACK) return 'api';
  return null;
}

export interface BlurredPhoto {
  /** The blurred copy: a file in the app's folder, or a data URI on the web. */
  uri: string;
  facesBlurred: number;
  remainingToday?: number;
}

/** Blurs the faces in the photo at `uri` and saves the result as `yspot-<id>.jpg`. */
export async function blurPhoto(uri: string, size: { width: number; height: number }, id: string): Promise<BlurredPhoto> {
  const method = blurMethod();
  if (!method) {
    throw new PhotoBlurError('Photo sharing needs the Y-Spot app build.', 'unavailable');
  }

  let uprightUri: string | null = null;
  try {
    uprightUri = await prepareUpright(uri, size);
    const result = method === 'device' ? await blurFacesOnDevice(uprightUri) : await blurWithApi(uprightUri);
    return { ...result, uri: await saveBlurred(result, id) };
  } catch (e) {
    if (e instanceof PhotoBlurError) throw e;
    throw new PhotoBlurError(e instanceof Error ? e.message : 'Could not blur the photo', 'failed');
  } finally {
    deleteTemp(uri);
    if (uprightUri) deleteTemp(uprightUri);
  }
}

/** Deletes a blurred photo the user decided not to share. */
export function discardPhoto(uri: string): void {
  if (Platform.OS === 'web') return; // a data URI; nothing on disk
  try {
    new File(uri).delete();
  } catch {
    // already gone
  }
}

/** Upright, size-capped JPEG. Blur methods read this file, so face positions match its pixels. */
async function prepareUpright(uri: string, size: { width: number; height: number }): Promise<string> {
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(size.width, size.height) > MAX_SIDE) {
    context.resize(size.width >= size.height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 });
  return saved.uri;
}

async function blurWithApi(uprightUri: string): Promise<BlurResult> {
  const photo = Platform.OS === 'web' ? await (await fetch(uprightUri)).blob() : new File(uprightUri);
  return blurFacesWithFloutage(photo);
}

async function saveBlurred(result: BlurResult, id: string): Promise<string> {
  // The web has no app folder; keep it as a data URI (stored with the photo record).
  if (Platform.OS === 'web') return `data:image/jpeg;base64,${result.base64}`;
  const file = new File(Paths.document, `yspot-${id}.jpg`);
  await file.write(result.base64, { encoding: 'base64' });
  return file.uri;
}

/** Never keep an unblurred copy around. Only touches files in our own cache (never the photo library). */
function deleteTemp(uri: string): void {
  if (Platform.OS === 'web' || !uri.startsWith(Paths.cache.uri)) return;
  try {
    new File(uri).delete();
  } catch {
    // already gone
  }
}
