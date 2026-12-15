/**
 * The SM monogram, rebuilt as vector geometry from public/logo.png:
 * two 43-unit radii for the S, parallel diagonals for the M, one shared baseline.
 */
export const LOGO_VIEWBOX = { w: 318, h: 165 } as const;

export const LOGO_PATHS = [
  // Top bar of the S, running into the M.
  "M45 0H128L217 75.5L318 0V164.5H291.5V51.5L216.5 109L121 28H4.4A43.5 43.5 0 0 1 45 0Z",
  // The folded middle ribbon.
  "M3.5 30.5L38 55L132 79.5A42.75 42.75 0 0 1 165.5 132.5L135 112L34 85.6A43.5 43.5 0 0 1 3.5 30.5Z",
  // Bottom bar.
  "M34 135H164.7A42.9 42.9 0 0 1 124 164.5H0Z",
] as const;
