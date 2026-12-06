import { ClipOp, ImageFormat, Skia, TileMode } from '@shopify/react-native-skia';
import { requireOptionalNativeModule } from 'expo';

import type { RNMLKitFaceDetector } from '@infinitered/react-native-mlkit-face-detection';

import type { BlurResult } from './photoBlurTypes';

// On-device face blur (app builds only): find faces with ML Kit, then draw a
// strong Gaussian blur over each one with Skia. Photos never leave the phone.

const JPEG_QUALITY = 85;
/** ML Kit skips faces narrower than this share of the image width. Low, because study rooms have distant faces. */
const MIN_FACE_SIZE = 0.02;
/** Extra margin around each detected face, as a share of its size (covers hair, ears and loose boxes). */
const FACE_PADDING = 0.35;

/** False in Expo Go and on the web, where the ML Kit native module isn't included. */
export function canBlurOnDevice(): boolean {
  return requireOptionalNativeModule('RNMLKitFaceDetection') != null;
}

let detector: Promise<RNMLKitFaceDetector> | null = null;

function getDetector(): Promise<RNMLKitFaceDetector> {
  detector ??= (async () => {
    // Imported here, not at the top: the package throws on import when its native module is missing.
    const { RNMLKitFaceDetector } = await import('@infinitered/react-native-mlkit-face-detection');
    const d = new RNMLKitFaceDetector({ performanceMode: 'accurate', minFaceSize: MIN_FACE_SIZE }, true);
    await d.initialize();
    if (d.status !== 'ready') throw new Error(d.error ?? 'Face detector did not start');
    return d;
  })().catch((e: unknown) => {
    detector = null; // let the next attempt retry
    throw e;
  });
  return detector;
}

/** Blurs the faces in an upright JPEG (see prepareUpright) and returns the result as base64 JPEG. */
export async function blurFacesOnDevice(uprightUri: string): Promise<BlurResult> {
  // Faces, in pixels of the upright image.
  const result = await (await getDetector()).detectFaces(uprightUri);
  if (!result?.success) throw new Error(result?.error ?? 'Face detection failed');

  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uprightUri));
  if (!image) throw new Error('Could not read the photo');
  const surface = Skia.Surface.MakeOffscreen(image.width(), image.height());
  if (!surface) throw new Error('Could not create a drawing surface');
  const canvas = surface.getCanvas();
  canvas.drawImage(image, 0, 0);

  if (result.faces.length > 0) {
    const clip = Skia.PathBuilder.Make();
    let largest = 0;
    for (const { frame } of result.faces) {
      const pad = Math.max(frame.size.x, frame.size.y) * FACE_PADDING;
      const w = frame.size.x + pad * 2;
      const h = frame.size.y + pad * 2;
      largest = Math.max(largest, w, h);
      clip.addRRect(Skia.RRectXY(Skia.XYWHRect(frame.origin.x - pad, frame.origin.y - pad, w, h), w / 2, h / 2));
    }
    // Strong enough that a face can't be recovered; scales with the biggest face.
    const sigma = Math.max(16, largest * 0.15);
    const blur = Skia.Paint();
    blur.setImageFilter(Skia.ImageFilter.MakeBlur(sigma, sigma, TileMode.Clamp));
    canvas.save();
    canvas.clipPath(clip.detach(), ClipOp.Intersect, true);
    canvas.drawImage(image, 0, 0, blur);
    canvas.restore();
  }

  surface.flush();
  const snapshot = surface.makeImageSnapshot();
  const base64 = (snapshot.makeNonTextureImage() ?? snapshot).encodeToBase64(ImageFormat.JPEG, JPEG_QUALITY);
  if (!base64) throw new Error('Could not encode the blurred photo');
  return { base64, facesBlurred: result.faces.length };
}
