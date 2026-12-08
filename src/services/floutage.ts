import { PhotoBlurError, type BlurResult } from './photoBlurTypes';

// Floutage face-blur API (https://floutage.com/api). Fallback: used where on-device
// blur doesn't exist (Expo Go, the web) or when ML Kit throws. The photo is sent
// to an outside service, and the free plan allows about 10 images a day.
// No imports from expo or react-native, so it can be tested outside the app.

// Options MUST go in the query string: Floutage ignores them as form fields
// (checked 2026-12-06: format=png as a form field still returned a JPEG), which
// silently left face detection off (its default is plates only).
// blur=99 is strongest-ish (range 5–201); confidence=0.2 is a bit below the default 0.25, to miss fewer faces.
const ENDPOINT = 'https://floutage.com/api/blur-json?faces=true&plates=false&format=jpeg&blur=99&confidence=0.2';
const TIMEOUT_MS = 30_000;

/**
 * A photo for the form: a Blob on the web, or an expo-file-system `File` on phones.
 * Expo's fetch (the global fetch since SDK 52) reads a part's bytes via `bytes()`;
 * it does NOT accept React Native's old `{ uri, name, type }` objects.
 */
export type UploadablePhoto = Blob | { name: string; type: string; bytes(): Promise<Uint8Array> };

interface FloutageResponse {
  success?: boolean;
  faces_found?: number;
  image_base64?: string;
  remaining?: number;
  error?: string;
  message?: string;
}

export async function blurFacesWithFloutage(photo: UploadablePhoto): Promise<BlurResult> {
  const form = new FormData();
  // Expo's FormData takes any object with bytes(); the DOM typings only know Blob.
  if (photo instanceof Blob) form.append('image', photo, 'photo.jpg');
  else form.append('image', photo as unknown as Blob);

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(ENDPOINT, { method: 'POST', body: form, signal: abort.signal });
  } catch (e) {
    const timedOut = abort.signal.aborted;
    const detail = e instanceof Error ? e.message : String(e);
    throw new PhotoBlurError(
      timedOut ? 'The blur service took too long. Try again.' : `Couldn’t send the photo to the blur service: ${detail}`,
      'failed',
    );
  } finally {
    clearTimeout(timer);
  }

  const data = (await response.json().catch(() => ({}))) as FloutageResponse;
  const remaining = Number(response.headers.get('x-remaining') ?? data.remaining);
  const detail = `${data.error ?? ''} ${data.message ?? ''}`.toLowerCase();

  if (response.status === 429 || response.status === 402 || /limit|quota/.test(detail)) {
    throw new PhotoBlurError('Today’s free blur limit is used up. Try again tomorrow.', 'limit');
  }
  if (!response.ok || !data.success || !data.image_base64) {
    throw new PhotoBlurError(`Blur service error (${response.status}).`, 'failed');
  }
  return {
    base64: data.image_base64,
    facesBlurred: data.faces_found ?? 0,
    remainingToday: Number.isFinite(remaining) ? remaining : undefined,
  };
}
