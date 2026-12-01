import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiTrendingUp, FiCheck } from "react-icons/fi";
import { Modal, Button } from "./ui";
import { fetchResultByUser } from "../utils/api";

const KEY = "analyticsImprovementPopupShown";

// Home: "Get your personalised improvement plan" (app parity) — shown once,
// 2s after home, and only to students who haven't taken a test yet.
export default function ImprovementPlanPopup() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer;
    const seen = (() => { try { return localStorage.getItem(KEY) === "true"; } catch { return true; } })();
    const uid = (() => { try { return localStorage.getItem("userId"); } catch { return null; } })();
    if (seen || !uid) return undefined;
    fetchResultByUser(uid)
      .then((res) => Array.isArray(res?.data) && res.data.length > 0)
      .catch((e) => e?.response?.status !== 404) // 404 = no tests yet
      .then((hasTests) => {
        if (!alive || hasTests) return;
        timer = setTimeout(() => { if (alive) setOpen(true); }, 2000);
      });
    return () => { alive = false; clearTimeout(timer); };
  }, []);

  const close = (go) => {
    try { localStorage.setItem(KEY, "true"); } catch { /* ignore */ }
    setOpen(false);
    if (go) navigate("/user/dashboard/test/portions");
  };

  return (
    <Modal open={open} onClose={() => close(false)} size="sm"
      footer={<>
        <Button variant="secondary" onClick={() => close(false)}>Do it later</Button>
        <Button onClick={() => close(true)}>Start a test</Button>
      </>}>
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary-soft text-primary flex items-center justify-center text-2xl"><FiTrendingUp /></div>
        <h2 className="text-xl font-bold text-ink">Get your personalised improvement plan</h2>
        <p className="text-sm text-ink-muted mt-2">
          To understand where you're losing marks, we need at least one test attempt. It helps us find your weak chapters and question types.
        </p>
      </div>
      <ul className="mt-4 space-y-2">
        {["Identify weak chapters", "Track your progress", "Get personalised tips"].map((t) => (
          <li key={t} className="flex items-center gap-2 text-sm text-ink"><FiCheck className="text-green-600" />{t}</li>
        ))}
      </ul>
    </Modal>
  );
}
