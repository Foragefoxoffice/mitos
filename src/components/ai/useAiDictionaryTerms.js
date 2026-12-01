import { useEffect, useState } from "react";
import { fetchDictionaryTerms, fetchTermExplanationById, fetchTermExplanation } from "../../utils/api";

// Dictionary keywords for one question + the explanation the student opened.
export function useAiDictionaryTerms(questionId, sourceType, language = "en") {
  const [terms, setTerms] = useState([]);
  const [selectedTerm, setSelectedTerm] = useState(null);
  const [explanation, setExplanation] = useState(null);
  const [loadingExplanation, setLoadingExplanation] = useState(false);

  useEffect(() => {
    let cancelled = false; // a late response must not paint another question
    setTerms([]);
    if (!questionId) return undefined;
    fetchDictionaryTerms(questionId, sourceType, language)
      .then((d) => { if (!cancelled) setTerms(d?.terms || []); })
      .catch(() => { if (!cancelled) setTerms([]); });
    return () => { cancelled = true; };
  }, [questionId, sourceType, language]);

  const openTerm = async (key) => {
    const entry = terms.find((t) => String(t.id) === String(key));
    setSelectedTerm(entry ? entry.match || entry.term : key);
    setExplanation(null);
    setLoadingExplanation(true);
    try {
      let data;
      if (entry) {
        try { data = await fetchTermExplanationById(entry.id, language); }
        catch (e) { if (e?.response?.status === 403) throw e; data = await fetchTermExplanation(entry.term); }
      } else {
        data = await fetchTermExplanation(key);
      }
      setExplanation(data);
      if (data?.language && data.language !== "en" && data.englishTerm) setSelectedTerm(`${data.term} (${data.englishTerm})`);
      else if (data?.term) setSelectedTerm(data.term);
      return { ok: true };
    } catch (e) {
      setExplanation(null);
      return { ok: false, locked: e?.response?.status === 403 };
    } finally {
      setLoadingExplanation(false);
    }
  };

  const closeTerm = () => { setSelectedTerm(null); setExplanation(null); };
  return { terms, selectedTerm, explanation, loadingExplanation, openTerm, closeTerm };
}

/** onClick for a container with highlighted terms (event delegation). */
export function termClickHandler({ isPremium, openTerm, onPremiumBlocked }) {
  return async (e) => {
    const el = e.target?.closest?.(".ai-term");
    if (!el) return;
    e.preventDefault();
    e.stopPropagation(); // don't also select the option the term sits in
    if (!isPremium) { onPremiumBlocked?.(); return; }
    const res = await openTerm(el.getAttribute("data-term"));
    if (res?.locked) onPremiumBlocked?.();
  };
}
