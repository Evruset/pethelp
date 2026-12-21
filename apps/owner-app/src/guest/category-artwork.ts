import type { CSSProperties } from 'react';

// Visible alpha>=64 bounds of the original 96x81 artwork. Preserve source bytes;
// position the subject, rather than its uneven transparent canvas, in the slot.
const bounds = {
  therapy: [19, 16, 89, 81],
  vaccination: [18, 15, 90, 81],
  diagnostic: [18, 20, 95, 81],
  dental: [26, 18, 96, 81],
  surgery: [33, 17, 96, 81],
  care: [24, 16, 96, 81],
  medicine: [28, 16, 96, 81],
  all: [36, 40, 94, 68],
} as const;

export function categoryArtworkStyle(kind: keyof typeof bounds): CSSProperties {
  const [left, top, right, bottom] = bounds[kind];
  const extent = Math.max(right - left, bottom - top);
  return {
    width: `calc(var(--category-symbol-size) * ${96 / extent})`,
    height: `calc(var(--category-symbol-size) * ${81 / extent})`,
    transform: `translate(-${((left + right) / 2 / 96) * 100}%, -${((top + bottom) / 2 / 81) * 100}%)`,
  };
}
