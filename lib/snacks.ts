/**
 * RCC GRILL // DAY CAMP — the snack board.
 *
 * Data only, no presentation. Prices live here and nowhere else so a change
 * before doors is one edit in one file.
 *
 * Amounts are integer cents. Nothing on this page adds anything up — the
 * board is static and the guest sends the amount themselves — but cents keep
 * the door open to totals later without inheriting float rounding.
 */

export type SnackItem = {
  id: string;
  name: string;
  /** Shown under the name. Omit rather than pad with filler. */
  note?: string;
  cents: number;
  /** Flip to false when it runs out; the board renders SOLD OUT. */
  available: boolean;
};

export const A_LA_CARTE: SnackItem[] = [
  { id: "burger", name: "Burger", cents: 600, available: true },
  { id: "hot-dog", name: "Hot Dog", cents: 400, available: true },
  { id: "drink", name: "Drink", cents: 200, available: true },
];

export const COMBOS: SnackItem[] = [
  {
    id: "burger-combo",
    name: "Burger + Chips + Drink",
    cents: 900,
    available: true,
  },
  {
    id: "dog-combo",
    name: "Hot Dog + Chips + Drink",
    cents: 700,
    available: true,
  },
  {
    id: "double-combo",
    name: "Burger + Hot Dog + Drink",
    cents: 1000,
    available: true,
  },
  { id: "two-burgers", name: "2 Burgers", cents: 1000, available: true },
];

/**
 * The house punch. Priced per cup, and NON-ALCOHOLIC — that label is not
 * decoration. RCC is not selling alcohol and the board must never read as if
 * it were, so the note ships with the item rather than being left to layout.
 */
export const GOLDEN_HOUR = {
  id: "golden-hour",
  name: "GOLDEN HOUR // 001",
  detail: "Ginger · Pineapple · Lemon · Orange · Sprite",
  note: "Non-alcoholic",
  unit: "per cup",
  cents: 500,
} as const;

/**
 * On the house. A separate structure from the priced board rather than items
 * with `cents: 0`, so nothing free can be rendered beside a price or picked
 * up by a future total.
 */
export const COMPLIMENTARY = [
  {
    id: "chips",
    name: "CHIPS",
    detail: "Help yourself",
  },
  {
    id: "water",
    name: "WATER",
    detail: "Stay hydrated",
  },
] as const;

/** 600 -> "$6", 650 -> "$6.50". Whole dollars stay clean on the board. */
export function price(cents: number): string {
  return cents % 100 === 0
    ? `$${cents / 100}`
    : `$${(cents / 100).toFixed(2)}`;
}
