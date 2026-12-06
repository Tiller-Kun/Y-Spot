import type { TimeRange, WeeklyHours } from '@/types/spot';

function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function hoursFor(hours: WeeklyHours, date: Date): TimeRange | null {
  const day = date.getDay();
  return day === 0 || day === 6 ? hours.weekends : hours.weekdays;
}

export function isOpenAt(hours: WeeklyHours, date: Date): boolean {
  const range = hoursFor(hours, date);
  if (!range) return false;
  const now = date.getHours() * 60 + date.getMinutes();
  return now >= toMinutes(range.open) && now < toMinutes(range.close);
}

/** Open spots with this many minutes or fewer left count as closing soon. */
export const CLOSING_SOON_MINUTES = 60;

export interface OpenStatus {
  open: boolean;
  /** Open, but closing within CLOSING_SOON_MINUTES. */
  closingSoon: boolean;
  label: string;
}

export function openStatus(hours: WeeklyHours, date: Date): OpenStatus {
  const range = hoursFor(hours, date);
  if (!range) return { open: false, closingSoon: false, label: 'Closed Today' };
  if (range.open === '00:00' && range.close === '24:00') return { open: true, closingSoon: false, label: 'Open 24 Hours' };
  const now = date.getHours() * 60 + date.getMinutes();
  if (isOpenAt(hours, date)) {
    const closingSoon = toMinutes(range.close) - now <= CLOSING_SOON_MINUTES;
    return { open: true, closingSoon, label: `Open Until ${range.close}` };
  }
  if (now < toMinutes(range.open)) return { open: false, closingSoon: false, label: `Opens At ${range.open}` };
  return { open: false, closingSoon: false, label: 'Closed Now' };
}

/** Badge tone for an open status: amber when closing soon, green when open, gray when closed. */
export function openStatusTone(status: OpenStatus): 'warning' | 'success' | 'neutral' {
  if (status.closingSoon) return 'warning';
  return status.open ? 'success' : 'neutral';
}

export function formatRange(range: TimeRange | null): string {
  return range ? `${range.open} – ${range.close}` : 'Closed';
}
