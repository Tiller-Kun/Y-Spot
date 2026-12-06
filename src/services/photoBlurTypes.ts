/** What a blur method hands back: the blurred photo as base64 JPEG. */
export interface BlurResult {
  base64: string;
  facesBlurred: number;
  /** Blurs left today, when the method has a daily limit (the Floutage API). */
  remainingToday?: number;
}

export class PhotoBlurError extends Error {
  constructor(
    message: string,
    /** unavailable: no blur method here. limit: the API's daily limit ran out. failed: anything else. */
    readonly reason: 'unavailable' | 'limit' | 'failed',
  ) {
    super(message);
    this.name = 'PhotoBlurError';
  }
}
