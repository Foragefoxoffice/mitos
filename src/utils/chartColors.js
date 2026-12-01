// Chart DATA colours (recharts needs literal colours for SVG strokes/fills).
// This is the one file the colour lint (scripts/check-colors.mjs) allows to
// hold hex values — UI colours everywhere else come from the theme tokens in
// src/index.css. Brand purple here matches --color-primary.
export const CHART = {
  axis: "#cccccc",
  grid: "#e0e0e0",
  tick: "#555555",
  text: "#2a2a2a",
  fallback: "#888888",
  dotFill: "#ffffff",
  accuracy: "#ff9800", // overall-accuracy line
  primary: "#35095e",
};

// Result categories (bars, legends, tooltips)
export const STATUS_COLORS = {
  Correct: "#4caf50",
  Wrong: "#ef5350",
  Unanswered: "#78909c",
  "Overall Accuracy": "#ff9800",
  Accuracy: "#4e79a7",
  "Total Questions": "#35095e",
};

// Gradient stops for the Correct / Wrong / Unanswered bars
export const STATUS_GRADIENTS = {
  correct: ["#4caf50", "#2e7d32"],
  wrong: ["#ef5350", "#c62828"],
  unanswered: ["#78909c", "#455a64"],
};

// Distinct series colours for per-subject / per-chapter lines
export const SERIES_PALETTE = [
  "#e6194b", "#3cb44b", "#4363d8", "#f58231", "#911eb4", "#42d4f4", "#f032e6",
  "#bfef45", "#ffd700", "#000000", "#a9a9a9", "#800000", "#469990", "#000075",
  "#9a6324", "#800080", "#808000", "#008080", "#e6beff", "#ffe119",
];

// Subject colours for SVG (donuts) — same values as the --color-phy11 /
// --color-chem11 / --color-bio11 theme tokens used by subject cards.
export const SUBJECT_HEX = {
  Physics: "#b57170",
  Chemistry: "#e1ad01",
  Biology: "#32cd32",
};
export const DONUT_TRACK = "#eceaf6";
