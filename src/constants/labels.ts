import type Ionicons from '@expo/vector-icons/Ionicons';

import { noiseColors } from '@/constants/theme';
import type { AccessRule, Intent, NoiseLevel, SpotCategory } from '@/types/spot';

// All user-facing wording for badges and filters lives here so it can be
// reviewed and translated in one place.

export const INTENT_OPTIONS: { value: Intent | 'all'; label: string }[] = [
  { value: 'all', label: 'See Everything' },
  { value: 'focus', label: 'Focus Alone' },
  { value: 'group', label: 'Group Work' },
  { value: 'relax', label: 'Relax and Talk' },
];

/** Ordered quietest to loudest; the filters rely on this order. */
export const NOISE_LEVELS: NoiseLevel[] = ['silent', 'quiet', 'moderate', 'lively'];

/**
 * The UI shows three noise levels; the data keeps four. "moderate" is shown as
 * "Talking OK" here only, so undoing it is a one-line change in toNoiseDisplay.
 */
export type NoiseDisplayLevel = 'silent' | 'quiet' | 'talking';

export function toNoiseDisplay(noise: NoiseLevel): NoiseDisplayLevel {
  switch (noise) {
    case 'silent':
      return 'silent';
    case 'quiet':
      return 'quiet';
    case 'moderate':
    case 'lively':
      return 'talking';
  }
}

/** Quietest to loudest, with the loudest raw level each display level covers (for the noise filter). */
export const NOISE_DISPLAY_LEVELS: { level: NoiseDisplayLevel; maxNoise: NoiseLevel }[] = [
  { level: 'silent', maxNoise: 'silent' },
  { level: 'quiet', maxNoise: 'quiet' },
  { level: 'talking', maxNoise: 'lively' },
];

/** Single source for how each noise level looks: label, icon and colors. */
export const noiseStyles: Record<
  NoiseDisplayLevel,
  { label: string; icon: keyof typeof Ionicons.glyphMap; dark: { bg: string; fg: string; border?: string } }
> = {
  silent: { label: 'Silent', icon: 'volume-mute-outline', dark: noiseColors.dark.silent },
  quiet: { label: 'Quiet', icon: 'volume-low-outline', dark: noiseColors.dark.quiet },
  talking: { label: 'Talking OK', icon: 'volume-medium-outline', dark: noiseColors.dark.talking },
};

export function noiseLabel(noise: NoiseLevel): string {
  return noiseStyles[toNoiseDisplay(noise)].label;
}

export const CATEGORY_LABELS: Record<SpotCategory, string> = {
  library: 'Library',
  lounge: 'Lounge',
  outdoor: 'Outdoor',
  cafe: 'Café',
  classroom: 'Classroom',
};

export const ACCESS_LABELS: Record<AccessRule, string> = {
  open: 'Open to everyone',
  student_id: 'Student ID needed',
  reservation: 'Reservation required',
  residents_only: 'Residents only (card access)',
};

/** Three levels (green / yellow / red) so the badge reads at a glance. */
export function crowdLevel(occupancy: number): 'low' | 'medium' | 'high' {
  if (occupancy < 0.35) return 'low';
  if (occupancy < 0.7) return 'medium';
  return 'high';
}

export const CROWD_LABELS = {
  low: 'Plenty of seats',
  medium: 'Moderately Busy',
  high: 'Usually Packed',
} as const;

/** English and Korean wording for one label. */
export interface Bilingual {
  en: string;
  ko: string;
}

/** Screen-reader text in both languages, English first: "Close photo, 사진 닫기". */
export function bilingual(label: Bilingual): string {
  return `${label.en}, ${label.ko}`;
}

/** The spot photo and the full-screen photo viewer. */
export const PHOTO_LABELS = {
  openViewer: { en: 'View photo full screen', ko: '사진 전체 화면으로 보기' },
  close: { en: 'Close photo', ko: '사진 닫기' },
  previous: { en: 'Previous photo', ko: '이전 사진' },
  next: { en: 'Next photo', ko: '다음 사진' },
  viewer: { en: 'Photo viewer. Pinch or double-tap to zoom, swipe down to close.', ko: '사진 보기. 두 손가락으로 확대하거나 두 번 탭해 확대하고, 아래로 밀어 닫습니다.' },
  position: (index: number, total: number): Bilingual => ({
    en: `Photo ${index} of ${total}`,
    ko: `사진 ${total}장 중 ${index}번째`,
  }),
} as const;
