import { useState } from "react";
import { Link } from "react-router-dom";
import PlanStatusBanner, { usePlanState } from "./components/PlanStatusBanner";
import { ArrowRight } from "lucide-react";
import useCatalog from "./useCatalog";
import PlanCard from "./components/PlanCard";
import FeatureTable from "./components/FeatureTable";
import { PageLoading, PageError } from "./components/PageState";

export default function PlansPage() {
  const { catalog, loading, error } = useCatalog();
  const plan = usePlanState();
  const [showPlansAnyway, setShowPlansAnyway] = useState(false);

  if (loading) return <PageLoading label="Loading plans..." />;
  if (error || !catalog) {
    return (
      <PageError message={error || "Couldn't load plans right now."}>
        <button
          onClick={() => window.location.reload()}
          className="text-sm font-semibold text-accent hover:underline"
        >
          Try again
        </button>
      </PageError>
    );
  }

  const plans = catalog.plans || [];
  const bestOfferPercent = Math.max(0, ...plans.map((p) => p.offerPercent || 0));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">
          NEET plans, priced simply
        </h1>
        <p className="mt-3 text-ink-muted text-base sm:text-lg">
          {plan.state === "guest"
            ? "Pay once, no auto-renewal. Log in with your WhatsApp number after paying."
            : "Pay once, no auto-renewal."}
        </p>
      </div>

      <PlanStatusBanner plan={plan} />

      {plan.state === "premium" && !showPlansAnyway ? (
        <button type="button" onClick={() => setShowPlansAnyway(true)} className="mt-6 text-sm font-semibold text-accent hover:underline">
          See plans to extend your access
        </button>
      ) : plans.length === 0 ? (
        <p className="mt-10 text-ink-muted">No plans are available right now. Please check back soon.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <PlanCard
              key={plan.code}
              plan={plan}
              highlight={bestOfferPercent > 0 && plan.offerPercent === bestOfferPercent}
            />
          ))}
        </div>
      )}

      {(catalog.bundle || (catalog.packages || []).length > 0) && (
        <Link
          to="/test-series"
          className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-line bg-primary-soft px-6 py-5 hover:bg-primary-soft transition-colors"
        >
          <div>
            <p className="font-semibold text-ink">Also need test series?</p>
            <p className="text-sm text-ink-muted mt-0.5">
              All-India mock tests and package-wise practice — browse Test Series.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-primary shrink-0" />
        </Link>
      )}

      {catalog.features && catalog.features.length > 0 && (
        <div className="mt-14">
          <h2 className="text-xl font-bold text-ink mb-4">Compare what you get</h2>
          <FeatureTable features={catalog.features} />
        </div>
      )}
    </div>
  );
}
