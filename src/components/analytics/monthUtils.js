// Month list + subject time split for the analytics page (ported from the app's UserAnalyticsScreen).
const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

export function availableMonths(results = []) {
  const map = new Map();
  results.forEach((r) => {
    if (!r?.createdAt) return;
    const d = new Date(r.createdAt);
    if (Number.isNaN(d.getTime())) return;
    const key = monthKey(d);
    if (!map.has(key)) map.set(key, { key, label: d.toLocaleString("en", { month: "long", year: "numeric" }) });
  });
  return [...map.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export function resultsInMonth(results = [], key) {
  if (!key) return results;
  return results.filter((r) => r?.createdAt && monthKey(new Date(r.createdAt)) === key);
}

const parse = (v) => { if (v && typeof v === "object") return v; try { return v ? JSON.parse(v) : {}; } catch { return {}; } };
const neet = (raw = "") => {
  const s = String(raw).toLowerCase();
  if (s.includes("phys")) return "Physics";
  if (s.includes("chem")) return "Chemistry";
  if (s.includes("bio") || s.includes("bot") || s.includes("zoo")) return "Biology";
  return null;
};

/** → null | { total, subjects: [{ name, seconds, pct }] } from resultsBySubject[].timeSpent */
export function subjectTime(results = []) {
  const t = { Physics: 0, Chemistry: 0, Biology: 0 };
  results.forEach((r) => {
    Object.values(parse(r.resultsBySubject)).forEach((e) => {
      const k = neet(e?.subjectName || e?.name);
      if (k && Number(e?.timeSpent) > 0) t[k] += Number(e.timeSpent);
    });
  });
  const total = t.Physics + t.Chemistry + t.Biology;
  if (!total) return null;
  return { total, subjects: Object.entries(t).map(([name, seconds]) => ({ name, seconds, pct: Math.round((seconds / total) * 100) })) };
}

export function formatSeconds(s) {
  if (!s || s < 60) return "< 1m";
  const m = Math.floor(s / 60);
  if (m >= 60) { const h = Math.floor(m / 60); return m % 60 ? `${h}h ${m % 60}m` : `${h}h`; }
  return s % 60 ? `${m}m ${s % 60}s` : `${m}m`;
}

const parseArr = (v) => { if (Array.isArray(v)) return v; try { const a = v ? JSON.parse(v) : []; return Array.isArray(a) ? a : []; } catch { return []; } };

/**
 * Weak topics from saved per-question responses (app: subjectTabsHelpers.groupForRN).
 * → [{ key, topicId, name, subject, subjectId, attempted, correct, wrong, wrongPct }] sorted worst first.
 */
export function weakTopics(results = []) {
  const map = new Map();
  results.forEach((t) => {
    parseArr(t.responses).forEach((r) => {
      if (r?.userOption == null) return;
      const key = r.topicId != null ? `id:${r.topicId}` : `name:${r.topic || "Unknown Topic"}`;
      if (!map.has(key)) {
        map.set(key, {
          key, topicId: r.topicId ?? null, name: r.topic || null,
          subject: r.rawSubject || r.subject || "Other", subjectId: r.subjectId ?? null,
          attempted: 0, correct: 0, wrong: 0,
        });
      }
      const row = map.get(key);
      if (!row.name && r.topic) row.name = r.topic;
      row.attempted++;
      if (r.isCorrect) row.correct++; else row.wrong++;
    });
  });
  return [...map.values()]
    .map((r) => ({ ...r, wrongPct: Math.round((r.wrong / r.attempted) * 100) }))
    .filter((r) => r.wrong > 0)
    .sort((a, b) => b.wrongPct - a.wrongPct || b.wrong - a.wrong);
}
