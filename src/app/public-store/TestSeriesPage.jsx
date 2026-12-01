import { Link } from "react-router-dom";
import { ArrowRight, ListChecks } from "lucide-react";
import useCatalog from "./useCatalog";
import { PageLoading, PageError } from "./components/PageState";
import { formatINR, checkoutUrl } from "../../utils/cart";
import { assetUrl } from "../../utils/publicApi";

export default function TestSeriesPage() {
  const { catalog, loading, error } = useCatalog();

  if (loading) return <PageLoading label="Loading test series..." />;
  if (error || !catalog) {
    return <PageError message={error || "Couldn't load test series right now."} />;
  }

  const packages = catalog.packages || [];
  const bundle = catalog.bundle;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <div className="max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-bold text-ink tracking-tight">Test Series</h1>
        <p className="mt-3 text-ink-muted text-base sm:text-lg">
          Full-syllabus mock tests, exam-day timing, and All-India ranking.
        </p>
      </div>

      {bundle && (
        <div className="mt-10 rounded-2xl bg-gradient-to-br from-primary-muted to-primary text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            {bundle.label && (
              <span className="inline-block text-xs font-bold uppercase tracking-wide bg-white/15 px-2.5 py-1 rounded-full mb-2">
                {bundle.label}
              </span>
            )}
            <h2 className="text-2xl font-bold">{bundle.title || "All-Access Test Series Bundle"}</h2>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{formatINR(bundle.price)}</span>
              {bundle.mrp > bundle.price && (
                <span className="text-white/60 line-through text-base">{formatINR(bundle.mrp)}</span>
              )}
            </div>
          </div>
          <Link
            to={checkoutUrl({ bundle: true })}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-primary font-semibold px-6 py-3 hover:bg-white/90 transition-colors shrink-0"
          >
            Buy the bundle <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {packages.length === 0 ? (
        <p className="mt-10 text-ink-muted">No packages are available right now. Please check back soon.</p>
      ) : (
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {packages.map((pkg) => (
            <div key={pkg.id} className="flex flex-col rounded-2xl border border-line bg-white p-6">
              {pkg.bannerImage && (
                <img
                  src={assetUrl(pkg.bannerImage)}
                  alt=""
                  className="w-full h-32 object-cover rounded-xl mb-4"
                />
              )}
              <h3 className="text-lg font-semibold text-ink">{pkg.title}</h3>
              {pkg.testCount > 0 && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                  <ListChecks className="w-4 h-4" /> {pkg.testCount} tests
                </p>
              )}
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-ink">{formatINR(pkg.price)}</span>
                {pkg.mrp > pkg.price && (
                  <span className="text-sm text-ink-muted line-through">{formatINR(pkg.mrp)}</span>
                )}
              </div>
              <div className="mt-6 flex flex-col gap-2">
                <Link
                  to={checkoutUrl({ packageId: pkg.id })}
                  className="inline-flex items-center justify-center rounded-xl bg-primary text-white font-semibold px-5 py-2.5 hover:bg-primary-hover transition-colors"
                >
                  Buy now
                </Link>
                <Link
                  to={`/test-series/${pkg.id}`}
                  className="inline-flex items-center justify-center rounded-full border border-line text-ink font-semibold px-5 py-2.5 hover:border-primary hover:text-primary transition-colors"
                >
                  View details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
