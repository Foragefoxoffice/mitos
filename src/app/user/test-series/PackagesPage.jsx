import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiAlertTriangle, FiBookOpen, FiChevronRight, FiLayers } from "react-icons/fi";
import { PageHeader, Badge, StateView, Button } from "../../../components/ui";
import { fetchTSPackages, fetchTSBundle } from "../../../utils/api";
import { packageStatus } from "../../../utils/testSeries";
import TSPayModal from "./TSPayModal";
import { formatINR } from "../../../utils/cart";
import DailyChallengeCard from "./DailyChallengeCard";

const BADGE = {
  free: { tone: "success", label: "Free" },
  purchased: { tone: "primary", label: "Purchased" },
  first_free: { tone: "warning", label: "1st test free" },
  coming_soon: { tone: "neutral", label: "Coming soon" },
};

// /user/test-series — all test-series packages for the logged-in student.
// `embedded`: shown as the "Test Series" tab on the home dashboard (which
// already has its own header and Daily Challenge card).
export default function PackagesPage({ embedded = false }) {
  const isLoggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();
  const navigate = useNavigate();
  const [packages, setPackages] = useState(null);
  const [bundle, setBundle] = useState(null);
  const [error, setError] = useState(null);
  const [bundleOpen, setBundleOpen] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setPackages(null);
    try {
      const [pkgs, b] = await Promise.all([fetchTSPackages(), fetchTSBundle()]);
      setPackages(Array.isArray(pkgs) ? pkgs : []);
      setBundle(b && b.isActive !== false ? b : null);
    } catch {
      setError("Couldn't load test series. Check your connection and try again.");
    }
  }, []);

  useEffect(() => { if (isLoggedIn) load(); }, [load, isLoggedIn]);

  // Bundle banner only while something paid is still unowned.
  const showBundle = useMemo(
    () => !!bundle && (packages || []).some((p) => packageStatus(p) === "first_free"),
    [bundle, packages]
  );

  return (
    <div className={embedded ? "space-y-5 mt-6" : "p-4 md:p-0 space-y-5"}>
      {!embedded && (
        <>
          <PageHeader title="Test Series" subtitle="Full-length and chapter tests with ranks and detailed analysis" />
          <DailyChallengeCard />
        </>
      )}

      {!isLoggedIn && (
        <StateView kind="empty" icon={<FiBookOpen />} title="Log in to see test series"
          message="Full-length and chapter tests with ranks — the first test of every series is free."
          action={<Button onClick={() => navigate("/login")}>Log in</Button>} />
      )}

      {showBundle && (
        <div className="rounded-xl border border-line bg-surface p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-primary-soft flex items-center justify-center shrink-0">
              <FiLayers className="text-primary text-xl" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-ink">{bundle.title || "All test series in one bundle"}</p>
              <p className="text-sm text-ink-muted">
                {formatINR(bundle.price)}
                {bundle.mrp && Number(bundle.mrp) > Number(bundle.price) && (
                  <span className="ml-2 line-through">{formatINR(bundle.mrp)}</span>
                )}
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setBundleOpen(true)}
            className="rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold px-5 py-2.5">
            Get the bundle
          </button>
        </div>
      )}

      {!isLoggedIn ? null : error ? (
        <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message={error}
          action={<Button size="sm" onClick={load}>Try again</Button>} />
      ) : packages === null ? (
        <StateView kind="loading" />
      ) : packages.length === 0 ? (
        <StateView kind="empty" icon={<FiBookOpen />} title="No test series yet" message="New test series will appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {packages.map((pkg) => {
            const status = packageStatus(pkg);
            const disabled = status === "coming_soon";
            const badge = BADGE[status];
            const testCount = pkg._count?.tests ?? 0;
            return (
              <button
                key={pkg.id}
                type="button"
                disabled={disabled}
                onClick={() => navigate(`/user/test-series/${pkg.id}`)}
                className={`text-left bg-surface border border-line rounded-xl p-5 shadow-sm transition flex flex-col gap-3 ${
                  disabled ? "opacity-60 cursor-not-allowed" : "hover:shadow-md hover:border-primary/40"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-bold text-ink text-lg leading-snug">{pkg.title}</h2>
                  <Badge tone={badge.tone} className="shrink-0">{badge.label}</Badge>
                </div>
                <p className="text-sm text-ink-muted">{testCount} tests</p>
                <div className="mt-auto flex items-center justify-between">
                  {status === "first_free" ? (
                    <span className="text-sm">
                      <span className="font-bold text-primary">{formatINR(pkg.price)}</span>
                      {pkg.mrp && Number(pkg.mrp) > Number(pkg.price) && (
                        <span className="ml-2 text-ink-muted line-through">{formatINR(pkg.mrp)}</span>
                      )}
                    </span>
                  ) : (
                    <span />
                  )}
                  {!disabled && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                      {status === "first_free" ? "Try free test" : "Open"} <FiChevronRight />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
      <TSPayModal open={bundleOpen} bundle={bundle} onClose={() => setBundleOpen(false)} onPurchased={load} />
    </div>
  );
}
