import { useWindowDimensions } from 'react-native';

import { spacing } from '@/constants/theme';

/** Narrowest a SpotCard gets before the grid drops a column. */
const MIN_CARD_WIDTH = 340;
const MAX_COLUMNS = 3;
/** Gap between cards, both across and down. */
export const CARD_GAP = spacing.md;

/**
 * Columns for a list of SpotCards: one on phones, two or three on tablets and desktop,
 * so each card keeps roughly the same shape on every screen instead of stretching wide.
 * `listPadding` is the list's horizontal padding on each side.
 */
export function useCardGrid(listPadding: number = spacing.lg) {
  const { width } = useWindowDimensions();
  const available = width - 2 * listPadding;
  const columns = Math.max(1, Math.min(MAX_COLUMNS, Math.floor((available + CARD_GAP) / (MIN_CARD_WIDTH + CARD_GAP))));
  const cardWidth = (available - (columns - 1) * CARD_GAP) / columns;
  return {
    columns,
    /** Fixed width for each card, so a half-full last row doesn't stretch. */
    cardStyle: columns > 1 ? { width: cardWidth } : undefined,
    /** Pass to FlatList's columnWrapperStyle (only allowed when there is more than one column). */
    columnWrapperStyle: columns > 1 ? { gap: CARD_GAP } : undefined,
  };
}
