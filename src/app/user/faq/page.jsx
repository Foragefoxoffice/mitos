import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiMail, FiSearch, FiSend } from "react-icons/fi";
import { PageHeader } from "../../../components/ui";
import { fetchAppSettings } from "../../../utils/api";

const SUPPORT_EMAIL = "support@mitoslearning.in";

// Answers describe what the app/web actually do today. {days} = trial_days from /settings.
const FAQS = [
  {
    cat: "Getting started",
    items: [
      ["What is Mitos Learning?",
        "Mitos Learning is a NEET preparation app. You get NCERT line-by-line questions and past-year questions for practice, custom chapter tests, full-length NEET tests, test series with all-India ranks, study material, and progress analytics. Everything works on the website and on the Android and iOS apps."],
      ["How do I log in?",
        "Log in with your phone number or email and the one-time code (OTP) we send you. There is no password to remember. If the code doesn't arrive, wait for the timer and tap Resend."],
      ["Can I use my account on more than one device?",
        "Your account stays signed in on one device at a time. If you log in on a new device, we ask whether to log out the other one. This keeps your account and your progress safe."],
      ["Can I change my class?",
        "Yes. Go to Settings and pick your class. Your subjects and chapters follow the class you choose."],
    ],
  },
  {
    cat: "Practice & tests",
    items: [
      ["How does practice work?",
        "Pick a subject, a chapter and a topic (or the full chapter), then choose a question type and how many questions. You see the answer and the explanation right after each question. If you leave midway, a Continue practice card on Home lets you pick up where you stopped."],
      ["What is the difference between Practice and Test?",
        "Practice shows the answer after every question. Test is timed and works like the real exam: +4 for a right answer, −1 for a wrong one, and you see your score, subject analysis and chapter analysis only after you submit."],
      ["What is the Error Book?",
        "Every question you get wrong in practice or a test goes into your Error Book, grouped by subject, chapter and topic. Practise them again from there; a question leaves the Error Book once you answer it correctly."],
      ["What are Mark Booster and Score Predictor?",
        "Mark Booster finds your weak chapters and concepts so you know what to work on next. Score Predictor estimates your NEET score out of 720 from the tests you took in the last 30 days."],
      ["Where can I see my old tests?",
        "Open My Tests. It lists the tests you took on any device, and you can review every answer with its solution."],
    ],
  },
  {
    cat: "Test series",
    items: [
      ["What is a test series?",
        "A set of full-length and chapter tests on a fixed schedule. Every test gives you a rank among all students, a detailed result and an answer review."],
      ["Is any test series free?",
        "The first test of every paid series is free, so you can try it before you buy. Some series are fully free."],
      ["Can I get a printed copy?",
        "Yes, for series that offer it. Choose Get printed copy on the series page and enter your delivery address."],
      ["What is the Daily Challenge?",
        "A short timed quiz on one chapter, posted regularly. Start it from the card at the top of Home."],
    ],
  },
  {
    cat: "Mitos AI",
    items: [
      ["What can Ask Mitos AI do?",
        "Ask Mitos AI explains any question step by step, gives hints, explains why the other options are wrong, and can make a similar question for you. From Home you can also ask about your weak topics and predicted score. It is part of Premium, with a daily limit."],
      ["Can I read questions in Hindi?",
        "Yes. Tap the EN | हिं switch on a question to read the question, options and explanation in Hindi."],
      ["What are the highlighted words in a solution?",
        "Highlighted words are key terms. Tap one to see a simple explanation, a memory trick and a real-life example (Premium)."],
    ],
  },
  {
    cat: "Plans & payment",
    items: [
      ["Is there a free trial?",
        "Yes. New students can start a {days}-day free trial of Premium. No payment details are needed. Look for Start Free Trial on Home or on the Plans page."],
      ["How do I pay?",
        "Payments go through Razorpay. You can pay with UPI, debit or credit card, or net banking."],
      ["My payment went through but Premium isn't active. What do I do?",
        "Log out and log in again, or wait a few minutes and refresh. If it still isn't active, email us with your registered phone number and the payment ID, and we'll fix it."],
    ],
  },
  {
    cat: "Help",
    items: [
      ["I found a wrong question or answer. How do I report it?",
        "Use the Report button on the question, pick what's wrong and add a note. Our team checks every report."],
      ["How do I contact support?",
        `Email ${SUPPORT_EMAIL} or use Help centre in Settings. Join our Telegram channel for updates.`],
    ],
  },
];

export default function FAQPage() {
  const [days, setDays] = useState(10);
  const [telegram, setTelegram] = useState(null);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState("Getting started-0");

  useEffect(() => {
    fetchAppSettings()
      .then((s) => {
        const n = parseInt(s?.trial_days, 10);
        if (n >= 1 && n <= 90) setDays(n);
        setTelegram(s?.telegram_link || null);
      })
      .catch(() => {});
  }, []);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS
      .filter((g) => cat === "All" || g.cat === cat)
      .map((g) => ({
        ...g,
        items: g.items
          .map(([qq, a], i) => ({ key: `${g.cat}-${i}`, q: qq, a: a.replace("{days}", days) }))
          .filter((it) => !q || it.q.toLowerCase().includes(q) || it.a.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length);
  }, [query, cat, days]);

  return (
    <div className="p-4 md:p-0 max-w-3xl mx-auto pb-10">
      <PageHeader title="Help & FAQs" subtitle="Quick answers about practice, tests, test series, AI and plans" />

      <div className="relative mb-4">
        <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search questions"
          className="w-full rounded-xl border border-line bg-surface pl-10 pr-4 py-3 text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 mb-6 -mx-1 px-1">
        {["All", ...FAQS.map((g) => g.cat)].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold border transition ${
              cat === c ? "bg-primary text-white border-primary" : "bg-surface text-ink border-line hover:bg-primary-soft"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center">
          <p className="font-semibold text-ink">No matching questions</p>
          <p className="text-sm text-ink-muted mt-1">Try a different word, or contact us below.</p>
        </div>
      ) : (
        <div className="space-y-7">
          {groups.map((g) => (
            <section key={g.cat}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2.5">{g.cat}</h2>
              <div className="rounded-xl border border-line bg-surface divide-y divide-line overflow-hidden">
                {g.items.map((it) => {
                  const isOpen = open === it.key || !!query.trim();
                  return (
                    <div key={it.key}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpen(open === it.key ? null : it.key)}
                        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-primary-soft/40"
                      >
                        <span className={`font-semibold ${isOpen ? "text-primary" : "text-ink"}`}>{it.q}</span>
                        <FiChevronDown className={`shrink-0 text-ink-muted transition-transform ${isOpen ? "rotate-180 text-primary" : ""}`} />
                      </button>
                      {isOpen && <p className="px-5 pb-5 -mt-1 text-ink-muted leading-relaxed">{it.a}</p>}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <div className="mt-8 rounded-xl bg-primary-soft p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-bold text-ink">Still need help?</p>
          <p className="text-sm text-ink-muted">Write to us and our team will get back to you.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Help Request")}`}
            className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold px-4 py-2.5"
          >
            <FiMail /> Email support
          </a>
          {telegram && (
            <a
              href={telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-surface border border-line text-ink font-semibold px-4 py-2.5 hover:bg-primary-soft"
            >
              <FiSend /> Telegram
            </a>
          )}
          <Link to="/user/settings" className="inline-flex items-center rounded-xl px-4 py-2.5 font-semibold text-primary hover:underline">
            Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
