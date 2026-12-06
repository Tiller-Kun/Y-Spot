import type { BlurResult } from './photoBlurTypes';

// Web build: no ML Kit, so on-device blur is never available here (photoBlur.ts
// falls back to the Floutage test API). Kept separate so the web bundle skips Skia and ML Kit.

export function canBlurOnDevice(): boolean {
  return false;
}

export async function blurFacesOnDevice(_uprightUri: string): Promise<BlurResult> {
  throw new Error('On-device face blur is not available on the web.');
}
