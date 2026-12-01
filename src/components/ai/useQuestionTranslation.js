import { useEffect, useRef, useState } from "react";
import { fetchTranslations, fetchTranslation } from "../../utils/api";

const BATCH = 300; // backend max ids per request
const FALLBACK_CONCURRENCY = 6;

// EN/HI switch for a screen. Loads the screen's questions in batches when
// Hindi is on; untranslated questions resolve to null (English shown).
export function useQuestionTranslation(questionId, sourceType, questionIds = null) {
  const [language, setLanguage] = useState("en");
  const [translations, setTranslations] = useState({});
  const requested = useRef(new Set());
  const mounted = useRef(true);
  // Set true on (re)mount — React StrictMode mounts, unmounts and mounts
  // again in dev; without resetting, every translation was dropped and the
  // Hindi toggle stayed on "loading" forever.
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const store = (entries) => { if (mounted.current) setTranslations((p) => ({ ...p, ...entries })); };

  const load = async (ids) => {
    const todo = ids.filter((id) => id && !requested.current.has(id));
    if (!todo.length) return;
    todo.forEach((id) => requested.current.add(id));
    for (let i = 0; i < todo.length; i += BATCH) {
      const chunk = todo.slice(i, i + BATCH);
      try {
        const found = await fetchTranslations(chunk, sourceType, "hi");
        store(Object.fromEntries(chunk.map((id) => [id, found[id] || null])));
      } catch {
        let next = 0;
        const worker = async () => {
          while (next < chunk.length) {
            const id = chunk[next++];
            try { store({ [id]: (await fetchTranslation(id, sourceType, "hi"))?.translation || null }); }
            catch { store({ [id]: null }); }
          }
        };
        await Promise.all(Array.from({ length: Math.min(FALLBACK_CONCURRENCY, chunk.length) }, worker));
      }
    }
  };

  const idsKey = Array.isArray(questionIds) ? questionIds.join(",") : "";
  useEffect(() => {
    if (language === "en") return;
    const ids = idsKey ? idsKey.split(",").map(Number) : [];
    const first = questionId ? [questionId, ...ids.filter((id) => id !== questionId)] : ids;
    load(first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, idsKey, questionId, sourceType]);

  const resolved = questionId != null && Object.prototype.hasOwnProperty.call(translations, questionId);
  return {
    language,
    setLanguage,
    translation: language === "hi" && resolved ? translations[questionId] : null,
    translationFor: (id) => (language === "hi" ? translations[id] || null : null),
    loading: language === "hi" && !!questionId && !resolved,
  };
}
