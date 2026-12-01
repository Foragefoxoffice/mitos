import { useEffect, useState } from "react";
import { fetchCatalog } from "../../utils/publicApi";

/** Loads the public checkout catalog (plans, test-series packages, bundle,
 * feature comparison) once. Shared by every public-store page. */
export default function useCatalog() {
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchCatalog()
      .then((data) => {
        if (!cancelled) setCatalog(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.message || "Couldn't load plans right now.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { catalog, loading, error };
}
