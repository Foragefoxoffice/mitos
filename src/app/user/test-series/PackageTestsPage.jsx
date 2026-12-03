import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiAlertTriangle, FiLock, FiCheckCircle, FiPlayCircle, FiFileText, FiVideo, FiBarChart2, FiList, FiXCircle, FiHelpCircle, FiClock, FiRepeat, FiPlay } from "react-icons/fi";
import { PageHeader, Badge, StateView, Button } from "../../../components/ui";
import { fetchTSPackages, fetchTSTests, fetchTSResults, fetchTSRanks, fetchTSBundle } from "../../../utils/api";
import { packageStatus, testStatus, assetUrl } from "../../../utils/testSeries";
import BuyModal from "./BuyModal";
import VideoModal from "../../../components/VideoModal";
import { openVideo } from "../../../utils/youtube";
import PhysicalCopyModal from "./PhysicalCopyModal";
import InstructionsModal from "./InstructionsModal";

// /user/test-series/:packageId — the tests inside one package.
export default function PackageTestsPage() {
  const { packageId } = useParams();
  const [searchParams] = useSearchParams();
  const openTestId = Number(searchParams.get("open")) || null;
  const navigate = useNavigate();

  const [pkg, setPkg] = useState(null);
  const [tests, setTests] = useState(null);
  const [results, setResults] = useState({}); // testId -> result
  const [ranks, setRanks] = useState({}); // testId -> { rank, total }
  const [bundle, setBundle] = useState(null);
  const [error, setError] = useState(null);
  const [buyOpen, setBuyOpen] = useState(false);
  const [video, setVideo] = useState(null); // lecture / solution video playing in-app
  const [physicalOpen, setPhysicalOpen] = useState(false);
  const [instructions, setInstructions] = useState(null); // { test, isRetake }
  const autoOpened = useRef(false);

  const load = useCallback(async () => {
    setError(null);
    setTests(null);
    try {
      const [pkgs, list, res, rk, b] = await Promise.all([
        fetchTSPackages(),
        fetchTSTests(packageId),
        fetchTSResults().catch(() => []),
        fetchTSRanks().catch(() => ({})),
        fetchTSBundle(),
      ]);
      const found = (pkgs || []).find((p) => String(p.id) === String(packageId));
      if (!found) {
        setError("This test series doesn't exist.");
        return;
      }
      setPkg(found);
      setTests(Array.isArray(list) ? list : []);
      setResults(Object.fromEntries((res || []).map((r) => [String(r.testId), r])));
      setRanks(Object.fromEntries(Object.entries(rk || {}).map(([k, v]) => [String(k), v])));
      setBundle(b && b.isActive !== false ? b : null);
    } catch {
      setError("Couldn't load these tests. Check your connection and try again.");
    }
  }, [packageId]);

  useEffect(() => { load(); }, [load]);

  const pkgStatus = useMemo(() => (pkg ? packageStatus(pkg) : null), [pkg]);

  const statusOf = useCallback(
    (test, index) => testStatus({ test, index, packageStatus: pkgStatus, attempted: !!results[String(test.id)] }),
    [pkgStatus, results]
  );

  const openTest = useCallback(
    (test, index) => {
      const st = statusOf(test, index);
      if (st === "coming_soon") return;
      if (st === "locked") { setBuyOpen(true); return; }
      setInstructions({ test, isRetake: st === "completed" });
    },
    [statusOf]
  );

  // Daily Challenge deep link: ?open=<testId> opens its instructions once.
  useEffect(() => {
    if (autoOpened.current || !openTestId || !tests) return;
    const index = tests.findIndex((t) => t.id === openTestId);
    if (index !== -1) {
      autoOpened.current = true;
      openTest(tests[index], index);
    }
  }, [openTestId, tests, openTest]);

  const goResult = (test, tab) =>
    navigate(`/user/test-series/result/${test.id}?tab=${tab}`, { state: { testName: test.name, videoUrl: test.videoUrl || null } });

  return (
    <div className="p-4 md:p-0 space-y-5">
      <PageHeader
        title={pkg?.title || "Test Series"}
        subtitle={tests ? `${tests.length} tests` : undefined}
        onBack={() => navigate("/user/test-series")}
        actions={pkgStatus === "first_free" ? (
          <Button size="sm" onClick={() => setBuyOpen(true)}>Unlock all tests</Button>
        ) : pkg?.isPurchased && Number(pkg.physicalPrice) > 0 && !pkg.isPhysicalPurchased ? (
          // Bought the e-test → can still order the printed copy (app parity)
          <Button size="sm" variant="secondary" onClick={() => setPhysicalOpen(true)}>Get printed copy</Button>
        ) : null}
      />

      {error ? (
        <StateView kind="error" icon={<FiAlertTriangle />} title="Couldn't load" message={error}
          action={<Button size="sm" onClick={load}>Try again</Button>} />
      ) : tests === null ? (
        <StateView kind="loading" />
      ) : tests.length === 0 ? (
        <StateView kind="empty" icon={<FiList />} title="No tests yet" message="Tests in this series will appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {tests.map((test, index) => {
            const st = statusOf(test, index);
            const result = results[String(test.id)];
            const rank = ranks[String(test.id)];
            const locked = st === "locked";
            const comingSoon = st === "coming_soon";
            const completed = st === "completed";
            const isFree = pkgStatus === "first_free" && index === 0 && !comingSoon;
            const count = test.totalQuestions || test._count?.questions || 0;
            const links = [
              !locked && test.notesUrl && { href: assetUrl(test.notesUrl), icon: <FiFileText />, label: "Notes" },
              !locked && test.materialVideoUrl && { href: test.materialVideoUrl, icon: <FiVideo />, label: "Lecture", video: true },
              completed && test.videoUrl && { href: test.videoUrl, icon: <FiPlayCircle />, label: "Solution", video: true },
            ].filter(Boolean);

            return (
              <div key={test.id}
                className={`group flex flex-col h-full bg-surface border border-line rounded-xl shadow-sm transition ${
                  comingSoon ? "opacity-60" : "hover:shadow-md hover:-translate-y-0.5"
                }`}>
                {/* Header: number / state + badge */}
                <div className="flex items-center justify-between gap-2 px-4 pt-4">
                  <span className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${
                    completed ? "bg-green-600 text-white" : locked ? "bg-gray-100 text-ink-muted" : "bg-primary text-white"
                  }`}>
                    {locked ? <FiLock /> : completed ? <FiCheckCircle /> : String(index + 1).padStart(2, "0")}
                  </span>
                  {completed && <Badge tone="success">Completed</Badge>}
                  {locked && <Badge tone="neutral">Locked</Badge>}
                  {comingSoon && <Badge tone="neutral">Coming soon</Badge>}
                  {!completed && !locked && !comingSoon && isFree && <Badge tone="warning">Free</Badge>}
                </div>

                {/* Body */}
                <div className="px-4 pt-3 flex-1 flex flex-col gap-2.5">
                  <h2 className={`font-bold leading-snug line-clamp-2 ${locked ? "text-ink-muted" : "text-ink"}`} title={test.name}>
                    {test.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                    <span className="inline-flex items-center gap-1"><FiHelpCircle /> {count} Qs</span>
                    <span className="inline-flex items-center gap-1"><FiClock /> {test.duration} min</span>
                  </div>
                  {Array.isArray(test.subjectConfigs) && test.subjectConfigs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {test.subjectConfigs.map((s) => (
                        <span key={s.id} className="text-xs px-2 py-0.5 rounded-full bg-primary-soft text-primary font-medium">
                          {s.subjectName} · {s.questionCount}
                        </span>
                      ))}
                    </div>
                  )}

                  {result && (
                    <div className="flex items-center justify-between rounded-xl bg-page border border-line px-3 py-2">
                      <div>
                        <p className="text-xs text-ink-muted">Score</p>
                        <p className="font-bold text-primary">{result.score}<span className="text-ink-muted font-medium">/{result.totalMarks}</span></p>
                      </div>
                      {rank && (
                        <div className="text-right">
                          <p className="text-xs text-ink-muted">Rank</p>
                          <p className="font-bold text-ink">#{rank.rank}<span className="text-ink-muted font-medium">/{rank.total}</span></p>
                        </div>
                      )}
                    </div>
                  )}

                  {links.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {links.map((l) => (
                        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer"
                          onClick={l.video ? (e) => { e.preventDefault(); openVideo(l.href, `${test.name} — ${l.label}`, setVideo); } : undefined}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-accent bg-accent/10 hover:bg-accent/20 rounded-full px-2.5 py-1">
                          {l.icon} {l.label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer actions */}
                <div className="px-4 pb-4 pt-4 mt-auto space-y-2">
                  {!comingSoon && (
                    <Button fullWidth variant={completed ? "secondary" : "primary"} onClick={() => openTest(test, index)}>
                      {locked ? <><FiLock /> Unlock</> : completed ? <><FiRepeat /> Retake</> : <><FiPlay /> Start test</>}
                    </Button>
                  )}
                  {completed && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {[["analytics", "Analytics", <FiBarChart2 key="a" />], ["answers", "Answers", <FiList key="b" />], ["errors", "Errors", <FiXCircle key="c" />]].map(([tabKey, label, icon]) => (
                        <button key={tabKey} type="button" onClick={() => goResult(test, tabKey)}
                          className="flex flex-col items-center gap-0.5 rounded-lg py-2 text-xs font-semibold text-primary hover:bg-primary-soft">
                          {icon}{label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <VideoModal video={video} onClose={() => setVideo(null)} />
      <BuyModal open={buyOpen} onClose={() => setBuyOpen(false)} pkg={pkg} bundle={bundle} onPurchased={load} />
      <PhysicalCopyModal open={physicalOpen} pkg={pkg} onClose={() => setPhysicalOpen(false)} onPurchased={load} />
      <InstructionsModal
        open={!!instructions}
        test={instructions?.test}
        isRetake={instructions?.isRetake}
        onClose={() => setInstructions(null)}
        onStart={() => {
          const t = instructions.test;
          setInstructions(null);
          navigate(`/user/test-series/test/${t.id}`, { state: { videoUrl: t.videoUrl || null, packageId: pkg?.id, testName: t.name } });
        }}
      />
    </div>
  );
}
