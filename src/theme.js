// theme.js
// Shared design tokens for the whole app -- single source of truth so every
// view renders as one consistent, professional system instead of independently
// drifting inline style sheets. PAGE is a warm parchment wash (books, lamp
// light, a study) -- distinct from the household ledger's sage and plan
// tracker's terracotta, so the three sibling apps read as one family while
// staying visually distinct at a glance.

export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif";

export const BG = "#FFFFFF";
export const CARD = "#FFFFFF";
export const PAGE = "#EFE6D8";
export const INK = "#221D17";
export const MUTE = "#79705F";
export const MUTE_SOFT = "#AFA492";
export const LINE = "#E6DCC9";
export const HEAD_BG = "rgba(255,255,255,0.55)";

export const TEAL = "#234A52";
export const TEAL_SOFT = "#DCE7E6";
export const BRICK = "#8C3B2E";
export const BRICK_SOFT = "#F1DFD8";
export const GOLD = "#96731A";
export const GOLD_SOFT = "#F2E7CE";
export const BLUE = "#3A5A78";
export const BLUE_SOFT = "#DEE7EE";

export const RADIUS = 16;
export const RADIUS_SM = 10;
export const SHADOW_CARD = "0 2px 6px rgba(34,29,23,0.06), 0 14px 32px rgba(34,29,23,0.10)";
export const TRANSITION = "120ms ease";

export const softTint = (color) => {
  if (color === TEAL) return TEAL_SOFT;
  if (color === BRICK) return BRICK_SOFT;
  if (color === GOLD) return GOLD_SOFT;
  if (color === BLUE) return BLUE_SOFT;
  return HEAD_BG;
};

// One accent per Browse folder (format) -- lesson gets the primary accent
// since it's the "built" teachable unit the other three feed into.
export const FORMAT_COLORS = {
  lesson: TEAL,
  presentation: GOLD,
  "discussion-prompt": BLUE,
  "reference-note": MUTE,
};

// Lesson readiness badge -- separate hue from every format/domain color so
// "ready to teach from" reads unambiguously at a glance next to the format pill.
export const READY = "#3F6B33";
export const READY_SOFT = "#E1E9DA";
export const NOT_READY = MUTE_SOFT;

// Presentation mode's low-chrome look -- dark and high-contrast so the
// dinner-table whiteboard stays legible from across the table, distinct
// from the editing UI's warm parchment.
export const PRESENT_BG = "#141210";
export const PRESENT_CARD = "#211D18";
export const PRESENT_INK = "#F5EFE3";
export const PRESENT_MUTE = "#B8AD98";
export const PRESENT_LINE = "#3A342B";
export const PRESENT_ACCENT = "#D9A62E";
