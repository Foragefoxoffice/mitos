import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Clock, HelpCircle, Check } from "lucide-react";
import { fetchPackage, assetUrl } from "../../utils/publicApi";
import { formatINR, checkoutUrl } from "../../utils/cart";
import useCatalog from "./useCatalog";
import { Select } from "../../components/ui";
import { PageLoading, PageError } from "./components/PageState";

export default function TestSeriesDetailPage() {
  const { id } = useParams();
  const { catalog } = useCatalog();
  const [pkg, setPkg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    fetchPackage(id)
      .then((data) => {
        if (!cancelled) setPkg(data);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status === 404) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) return <PageLoading label="Loading package..." />;

  if (notFound || !pkg) {
    return (
      <PageError message="This test series package isn't available right now.">
        <Link to="/test-series" className="text-sm font-semibold text-accent hover:underline">
          Browse test series
        </Link>
      </PageError>
    );
  }

  const featureList = Array.isArray(pkg.features) && pkg.features.every((f) => typeof f === "string")
    ? pkg.features
    : null;
  const tests = pkg.tests || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      {pkg.bannerImage && (
        <img src={assetUrl(pkg.bannerImage)} alt="" className="w-full h-48 sm:h-64 object-cover rounded-2xl mb-8" />
      )}

      <h1 className="text-2xl sm:text-3xl font-bold text-ink">{pkg.title}</h1>

      {pkg.description && (
        <p className="mt-4 text-ink-muted whitespace-pre-line">{pkg.description}</p>
      )}

      {featureList && (
        <ul className="mt-6 grid sm:grid-cols-2 gap-2.5">
          {featureList.map((f) => (
            <li key={f} className="flex items-start gap-2 text-sm text-ink">
              <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" /> {f}
            </li>
          ))}
        </ul>
      )}

      {tests.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-ink mb-3">Tests included</h2>
          <div className="divide-y divide-gray-100 border border-line rounded-2xl overflow-hidden">
            {tests.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-4 px-4 py-3 bg-white">
                <span className="text-sm font-medium text-ink">{t.name}</span>
                <div className="flex items-center gap-4 text-xs text-ink-muted shrink-0">
                  {t.totalQuestions != null && (
                    <span className="flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> {t.totalQuestions} Qs
                    </span>
                  )}
                  {t.duration != null && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> {t.duration} min
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 rounded-2xl border border-line p-6 sm:p-7 sticky bottom-4 bg-white shadow-lg shadow-gray-200/60">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-ink">{formatINR(pkg.price)}</span>
          {pkg.mrp > pkg.price && (
            <span className="text-base text-ink-muted line-through">{formatINR(pkg.mrp)}</span>
          )}
        </div>
        {pkg.paymentSubtitle && <p className="mt-1 text-sm text-ink-muted">{pkg.paymentSubtitle}</p>}

        {catalog?.plans?.length > 0 && (
          <div className="mt-5">
            <label className="block text-sm font-medium text-ink mb-1.5">
              Add a NEET plan (optional)
            </label>
            <Select
              size="sm"
              aria-label="Add a plan"
              value={selectedPlan}
              onChange={setSelectedPlan}
              options={[
                { value: "", label: "No thanks, just this package" },
                ...catalog.plans.map((plan) => ({ value: plan.code, label: `${plan.title} — ${formatINR(plan.finalPrice)}` })),
              ]}
            />
          </div>
        )}

        <Link
          to={checkoutUrl({ packageId: pkg.id, plan: selectedPlan || undefined })}
          className="mt-6 flex items-center justify-center rounded-xl bg-primary text-white font-semibold px-5 py-3.5 hover:bg-primary-hover transition-colors"
        >
          Buy now
        </Link>
      </div>
    </div>
  );
}
