import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import { blurFacesOnDevice, canBlurOnDevice } from './faceBlur';
import { blurFacesWithFloutage } from './floutage';
import { PhotoBlurError, type BlurResult } from './photoBlurTypes';

export { PhotoBlurError } from './photoBlurTypes';

// Every shared photo has its faces blurred before it's saved; the original is never kept.
// 1. Re-encode the picked photo upright (bakes in EXIF rotation) and cap its size.
// 2. Blur faces: on the phone with ML Kit (app builds). If that isn't available or
//    throws, send the photo to the Floutage API instead (Expo Go, the web, or an ML Kit error).
// 3. Save only the blurred copy. Any failure throws, so nothing is saved (fail closed).

/** Longest side of the saved photo. Big enough to spot small faces, well under the 5 MB bucket limit. */
const MAX_SIDE = 2048;

export type BlurMethod = 'device' | 'api';

/** How photos get blurred here first. 'device' still falls back to the API if ML Kit errors. */
export function blurMethod(): BlurMethod {
  return canBlurOnDevice() ? 'device' : 'api';
}

export interface BlurredPhoto {
  /** The blurred copy: a file in the app's folder, or a data URI on the web. */
  uri: string;
  facesBlurred: number;
  remainingToday?: number;
  /** Which method actually blurred it (the API when on-device blur failed). */
  method: BlurMethod;
}

/** Blurs the faces in the photo at `uri` and saves the result as `yspot-<id>.jpg`. */
export async function blurPhoto(uri: string, size: { width: number; height: number }, id: string): Promise<BlurredPhoto> {
  let uprightUri: string | null = null;
  try {
    uprightUri = await prepareUpright(uri, size);
    let method = blurMethod();
    let result: BlurResult;
    if (method === 'device') {
      try {
        result = await blurFacesOnDevice(uprightUri);
      } catch (e) {
        console.warn('On-device face blur failed; falling back to Floutage.', e);
        method = 'api';
        result = await blurWithApi(uprightUri);
      }
    } else {
      result = await blurWithApi(uprightUri);
    }
    return { ...result, method, uri: await saveBlurred(result, id) };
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
