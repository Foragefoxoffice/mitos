// Colour lint for the consistent-UI migration
// (docs/superpowers/plans/2026-11-27-web-consistent-ui.md).
// Files listed in MIGRATED must use theme tokens (bg-primary, text-ink, …)
// instead of raw hex colours. Chart/data colours that legitimately stay hex
// go in CHART_ALLOWLIST with a reason. Exit 1 on any violation.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// Paths relative to frontend/. A trailing "/" means "everything under it".
export const MIGRATED = [
  "src/components/ui/",
  "src/app/ui-kit/",
  "src/components/commonLoader.jsx",
  // Task 3 — shell, login, register
  "src/components/user/menu.jsx",
  "src/components/user/navbar.jsx",
  "src/components/UserDropdown.jsx",
  "src/components/user/Layout.jsx",
  "src/app/user/layout.jsx",
  "src/components/user/practicenavbar.jsx",
  "src/components/user/testnavbar.jsx",
  "src/app/otpAuthPage/page.jsx",
  "src/app/register/page.jsx",
  "src/components/AlreadyLoggedInModal.jsx",
  // Task 4 — dashboard + selection flows
  "src/app/user/dashboard/page.jsx",
  "src/components/practice/",
  "src/components/study-material/",
  "src/components/test/",
  "src/components/user/BannerComponent.jsx",
  "src/components/PremiumPopup.jsx",
  // Task 5 — practice + test screens
  "src/app/user/practice/",
  "src/app/user/test/",
  "src/components/fulltest/",
  "src/components/ImagePopup.jsx",
  "src/components/Notification.jsx",
  "src/components/ReportQuestionModal.jsx",
  // Task 6 — analytics, score predictor, leaderboard
  "src/app/user/progress/",
  "src/components/ChartByMonth.jsx",
  "src/components/ResultsByMonth.jsx",
  "src/components/SubjectTabs.jsx",
  "src/app/user/neet-score-predictor/",
  "src/app/user/leaderboard/",
  "src/utils/chartColors.js",
  // Task 7 — remaining student pages
  "src/app/user/favorite/",
  "src/app/user/my-tests/",
  "src/app/user/news/",
  "src/app/user/notifications/",
  "src/app/user/settings/",
  "src/app/user/faq/",
  "src/app/user/study-materials/",
  "src/app/freeMaterials/",
  "src/components/ErrorBoundary.jsx",
  "src/components/customize/",
  // Task 8 — store
  "src/app/public-store/",
  // Phase 1 — test series + 404
  "src/app/user/test-series/",
  "src/app/not-found/",
  // Phase 2 — AI
  "src/components/ai/",
  "src/components/results/",
  // Phase 3
  "src/app/user/error-book/",
  "src/components/topic/",
  "src/components/practice/topics.jsx",
  "src/components/study-material/topics.jsx",
  "src/components/trial/",
  "src/components/analytics/",
  "src/components/ScoreCard.jsx",
  "src/components/ImprovementPlanPopup.jsx",
  "src/app/user/test-series/PhysicalCopyModal.jsx",
  "src/app/public-store/components/PlanStatusBanner.jsx",
  "src/components/ContinuePracticeCard.jsx",
];

// { file, hex, reason } — hex compared case-insensitively; hex "*" allows
// every colour in that file (only for pure data-colour modules).
export const CHART_ALLOWLIST = [
  { file: "src/utils/chartColors.js", hex: "*", reason: "recharts/SVG data colours (series, status, subjects) — the one hex module" },
  { file: "src/app/public-store/CheckoutPage.jsx", hex: "#35095E", reason: "Razorpay checkout widget theme needs a hex (= --color-primary)" },
  { file: "src/app/user/test-series/PhysicalCopyModal.jsx", hex: "#35095E", reason: "Razorpay checkout widget theme needs a hex (= --color-primary)" },
  { file: "src/app/user/test-series/TSPayModal.jsx", hex: "#35095E", reason: "Razorpay checkout widget theme needs a hex (= --color-primary)" },
];

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
// Named Tailwind palette colours that duplicate the brand/accent/neutral tokens
// (blue/indigo/sky/cyan/violet/purple/fuchsia/pink/teal/emerald/yellow) are
// not allowed in migrated files either — use tokens or semantic green/red/amber.
const NAMED = /(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border|from|to|via|ring|fill|stroke|accent|outline|decoration)-(?:blue|indigo|sky|cyan|violet|purple|fuchsia|pink|teal|emerald|yellow|lime)-\d{2,3}(?:\/\d+)?(?![\w-])/g;
// Green CTAs: semantic green is allowed for result states, but not bg-green-500
// on buttons (the old green "btn" look).
const GREEN_CTA = /\bbtn\b[^"'`]*\bbg-green-500\b|\bbg-green-500\b[^"'`]*\bbtn\b/g;

function listFiles(entry) {
  const abs = path.join(ROOT, entry);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [entry];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap((d) =>
    listFiles(path.join(entry, d.name) + (d.isDirectory() ? "/" : ""))
  ).filter((f) => /\.(jsx?|tsx?)$/.test(f));
}

const files = [...new Set(MIGRATED.flatMap(listFiles))];
const allowed = (file, hex) =>
  CHART_ALLOWLIST.some((a) => a.file === file && (a.hex === "*" || a.hex.toLowerCase() === hex.toLowerCase()));

const problems = [];
for (const file of files) {
  const lines = fs.readFileSync(path.join(ROOT, file), "utf8").split("\n");
  lines.forEach((line, i) => {
    // skip comments-only lines
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    for (const m of line.matchAll(HEX)) {
      if (!allowed(file, m[0])) problems.push(`${file}:${i + 1} ${m[0]}`);
    }
    for (const m of line.matchAll(NAMED)) {
      if (!allowed(file, m[0])) problems.push(`${file}:${i + 1} ${m[0]} (named palette colour)`);
    }
    for (const m of line.matchAll(GREEN_CTA)) problems.push(`${file}:${i + 1} green .btn CTA (use primary)`);
  });
}

if (problems.length) {
  console.error(`Raw hex colours in migrated files (use theme tokens):\n${problems.join("\n")}`);
  process.exit(1);
}
console.log(`colors OK (${files.length} files)`);
