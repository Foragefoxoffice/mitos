import { useState } from "react";
import { motion } from "framer-motion";
import ChartComparison from "./ChartComparison";
import { HiSparkles } from "react-icons/hi2";
import {
  FiArrowRight, FiBookOpen, FiTarget, FiBarChart2, FiAward, FiXCircle, FiClock,
  FiPlayCircle, FiFileText, FiRepeat, FiTrendingUp, FiLayers, FiZap, FiMenu, FiX,
  FiCheck, FiStar, FiUsers, FiSmartphone, FiGlobe, FiMessageCircle, FiHelpCircle,
} from "react-icons/fi";

// Public landing page (/). Content mirrors what the product actually does
// today (Dec 2026): Mitos AI first, then practice → tests → test series →
// analytics. Numbers are the ones used across the app/store copy.
const PLAY_URL = "https://play.google.com/store/apps/details?id=com.mitoslearning";
const APPSTORE_URL = "https://apps.apple.com/app/id6787350159";

const fade = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, ease: "easeOut" },
};

const STATS = [
  { value: "50,000+", label: "NCERT line-by-line questions" },
  { value: "10+", label: "question types for every NCERT line" },
  { value: "35 yrs", label: "NEET previous year questions" },
  { value: "24×7", label: "Mitos AI help on every question" },
];

const AI_FEATURES = [
  {
    icon: HiSparkles,
    title: "Ask Mitos AI on any question",
    desc: "Stuck? Get a step-by-step explanation, a hint, the concept being tested, or why each wrong option is wrong — right next to the question.",
    chips: ["Explain step by step", "Give me a hint", "Why are the other options wrong?"],
  },
  {
    icon: FiRepeat,
    title: "Similar questions, instantly",
    desc: "Got it wrong — or right by luck? One tap creates a fresh question on the same concept so you know you've really got it.",
    chips: ["Give me a similar question"],
  },
  {
    icon: FiBookOpen,
    title: "AI Dictionary for tough terms",
    desc: "Key terms in solutions are highlighted. Tap one for a simple meaning, an ‘explain like I'm 5’ version, a memory trick and a real-life example.",
    chips: ["Simple", "ELI5", "Detailed"],
  },
  {
    icon: FiGlobe,
    title: "English ⇄ हिंदी in one tap",
    desc: "Read any question, its options and the solution in Hindi with the EN | हिं switch — in practice, tests and reviews.",
    chips: ["EN", "हिं"],
  },
];

const PILLARS = [
  {
    icon: FiTarget,
    tag: "Practice",
    title: "Practice every NCERT line, every way NEET can ask it",
    points: [
      "50,000+ line-by-line NCERT questions with NCERT reference",
      "10+ question types — assertion-reason, match, statements, numericals…",
      "35 years of NEET PYQs with solutions",
      "Topic videos and notes right on the topic card",
      "Pick up where you left off — your session is saved",
    ],
  },
  {
    icon: FiClock,
    tag: "Tests",
    title: "Real NEET tests, as many as you want",
    points: [
      "Unlimited full NEET tests and custom chapter tests",
      "NEET marking (+4 / −1) and a real exam timer",
      "Subject, question-type and chapter-wise analysis after every test",
      "Review every answer with solutions, AI and Hindi",
    ],
  },
  {
    icon: FiAward,
    tag: "Test Series",
    title: "Test series with All-India ranks",
    points: [
      "Full-length and chapter tests on a schedule, with your rank",
      "First test of every series is free",
      "Daily Challenge — a short quiz to keep you sharp",
      "Printed copy delivered for selected series",
    ],
  },
  {
    icon: FiBarChart2,
    tag: "Analytics",
    title: "Know exactly what to fix next",
    points: [
      "NEET Score Predictor — your estimated score out of 720",
      "Mark Booster finds your weak chapters and concepts",
      "Error Book collects every mistake until you fix it",
      "Weekly and monthly accuracy, time spent and Leader Board",
    ],
  },
];

// Illustrative curve for the "with vs without Mitos" chart (not measured data).
const CHART_DATA = [
  { label: "Week 1", withMitos: 8, withoutMitos: 6 },
  { label: "Week 2", withMitos: 22, withoutMitos: 9 },
  { label: "Week 3", withMitos: 24, withoutMitos: 5 },
  { label: "Week 4", withMitos: 30, withoutMitos: 7 },
  { label: "Week 5", withMitos: 36, withoutMitos: 10 },
];

const STEPS = [
  { icon: FiTarget, title: "Practice", desc: "Work through NCERT line by line in every question type. Ask Mitos AI whenever you're stuck." },
  { icon: FiClock, title: "Test", desc: "Take full NEET or chapter tests. See your score, rank and chapter-wise analysis." },
  { icon: FiTrendingUp, title: "Fix & improve", desc: "Error Book, Mark Booster and similar questions turn every mistake into marks." },
];

function Header() {
  const [open, setOpen] = useState(false);
  const links = [
    ["#ai", "Mitos AI"],
    ["#features", "Features"],
    ["/test-series", "Test Series"],
    ["/plans", "Plans"],
  ];
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a href="/" className="shrink-0"><img src="/images/practice/header-logo.png" alt="Mitos Learning" className="h-9 w-auto" /></a>
        <nav className="hidden md:flex items-center gap-1">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="px-3 py-2 rounded-full text-sm font-semibold text-ink hover:text-primary hover:bg-primary-soft">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href="/login" className="hidden sm:inline-flex rounded-full px-4 py-2 text-sm font-semibold text-primary hover:bg-primary-soft">Log in</a>
          <a href="/user/dashboard" className="inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-4 py-2">
            Start free <FiArrowRight />
          </a>
          <button type="button" aria-label="Menu" onClick={() => setOpen((v) => !v)} className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-ink hover:bg-primary-soft">
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="md:hidden border-t border-line px-4 py-2 flex flex-col">
          {[...links, ["/login", "Log in"]].map(([href, label]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className="py-2.5 text-sm font-semibold text-ink">{label}</a>
          ))}
        </nav>
      )}
    </header>
  );
}

// Static illustration of the AI tutor (no live calls on the landing page).
function AiMock() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 bg-primary-muted/30 blur-3xl rounded-full" aria-hidden />
      <div className="relative rounded-2xl bg-white shadow-2xl border border-white/40 p-4 sm:p-5 text-left">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-ink-muted">Question 12 · Biology</span>
          <span className="inline-flex rounded-full bg-primary-soft p-0.5 text-[11px] font-bold">
            <span className="rounded-full bg-primary text-white px-2 py-0.5">EN</span><span className="px-2 py-0.5 text-primary">हिं</span>
          </span>
        </div>
        <p className="text-sm text-ink font-medium leading-relaxed">
          Which of the following is the site of <span className="border-b-2 border-dotted border-primary text-primary">photorespiration</span> in C₃ plants?
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {["Chloroplast only", "Mitochondria only", "Chloroplast, peroxisome & mitochondria", "Peroxisome only"].map((o, i) => (
            <div key={o} className={`rounded-lg border px-2.5 py-2 ${i === 2 ? "border-green-500 bg-green-50 text-ink font-semibold" : "border-line text-ink-muted"}`}>
              <b className="mr-1">{"ABCD"[i]}</b>{o}
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-page border border-line p-3 space-y-2">
          <div className="flex justify-end">
            <span className="rounded-2xl rounded-br-sm bg-primary text-white text-xs px-3 py-2">Explain step by step</span>
          </div>
          <div className="flex gap-2">
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-primary-muted text-white flex items-center justify-center shrink-0"><HiSparkles size={12} /></span>
            <p className="text-xs text-ink leading-relaxed">
              <b>Step 1:</b> RuBisCO fixes O₂ instead of CO₂ in the chloroplast…<br />
              <b>Step 2:</b> glycolate moves to the peroxisome, then glycine to the mitochondria — so all three are involved.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {["Give me a similar question", "Why is B wrong?"].map((c) => (
              <span key={c} className="rounded-full border border-line bg-white text-primary text-[11px] font-semibold px-2.5 py-1">{c}</span>
            ))}
          </div>
        </div>
      </div>
      <div className="hidden sm:block absolute -right-4 -bottom-6 w-56 rounded-xl bg-white shadow-xl border border-line p-3 text-left">
        <p className="text-[11px] font-bold text-primary flex items-center gap-1"><FiBookOpen /> AI Dictionary · ELI5</p>
        <p className="text-xs text-ink mt-1"><b>Photorespiration</b> — the leaf "breathes the wrong gas" and wastes energy on hot days.</p>
      </div>
    </div>
  );
}

function StoreButtons({ light = false }) {
  const cls = light
    ? "bg-white text-ink hover:bg-primary-soft"
    : "bg-ink text-white hover:opacity-90";
  return (
    <div className="flex flex-wrap gap-3">
      <a href={PLAY_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2.5 rounded-xl px-4 py-2.5 ${cls}`}>
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden><path d="M3 20.5V3.5c0-.59.34-1.11.84-1.35L13.69 12l-9.85 9.85A1.49 1.49 0 0 1 3 20.5m13.81-5.38L6.05 21.34l8.49-8.49 2.27 2.27m3.35-4.31c.34.27.59.69.59 1.19s-.22.9-.57 1.18l-2.29 1.32-2.5-2.5 2.5-2.5 2.27 1.31M6.05 2.66l10.76 6.22-2.27 2.27-8.49-8.49z" /></svg>
        <span className="text-left leading-tight"><span className="block text-[10px] opacity-70">GET IT ON</span><span className="font-semibold">Google Play</span></span>
      </a>
      <a href={APPSTORE_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2.5 rounded-xl px-4 py-2.5 ${cls}`}>
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor" aria-hidden><path d="M16.37 12.6c-.02-2.24 1.83-3.32 1.91-3.37-1.04-1.52-2.66-1.73-3.24-1.75-1.38-.14-2.69.81-3.39.81-.7 0-1.78-.79-2.93-.77-1.5.02-2.89.88-3.67 2.23-1.57 2.72-.4 6.74 1.12 8.95.75 1.08 1.63 2.29 2.79 2.25 1.12-.05 1.54-.72 2.9-.72 1.35 0 1.73.72 2.92.7 1.21-.02 1.97-1.1 2.71-2.18.85-1.25 1.2-2.47 1.22-2.53-.03-.01-2.34-.9-2.36-3.56zM14.14 6.03c.62-.75 1.04-1.79.92-2.83-.89.04-1.97.6-2.61 1.34-.57.66-1.07 1.72-.94 2.74 1 .08 2.01-.51 2.63-1.25z" /></svg>
        <span className="text-left leading-tight"><span className="block text-[10px] opacity-70">Download on the</span><span className="font-semibold">App Store</span></span>
      </a>
    </div>
  );
}

export default function LandingPage() {
  return (
    <main className="bg-white text-ink overflow-x-hidden">
      <Header />

      {/* HERO */}
      <section className="relative bg-gradient-to-br from-primary via-primary-hover to-primary-muted text-white">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px)] [background-size:28px_28px]" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center">
          <motion.div {...fade}>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3 py-1.5 text-xs sm:text-sm font-semibold">
              <HiSparkles className="text-amber-300" /> New · Mitos AI — your 24×7 NEET tutor
            </span>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight">
              Every NCERT line.<br />Every question type.<br />
              <span className="text-amber-300">An AI tutor</span> for every doubt.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-white/85 max-w-xl">
              Practise 50,000+ NCERT line-by-line questions, take real NEET tests with All-India ranks,
              and get step-by-step help from Mitos AI — in English or हिंदी.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="/user/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-white text-primary font-bold px-6 py-3.5 shadow-lg hover:bg-primary-soft">
                Start your free trial <FiArrowRight />
              </a>
              <a href="/plans" className="inline-flex items-center gap-2 rounded-xl border border-white/40 text-white font-semibold px-6 py-3.5 hover:bg-white/10">
                See plans
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/85">
              <span className="inline-flex items-center gap-1.5"><FiUsers /> 10,000+ NEET aspirants</span>
              <span className="inline-flex items-center gap-1.5"><FiStar className="text-amber-300" /> 4.5+ rating</span>
              <span className="inline-flex items-center gap-1.5"><FiSmartphone /> Web, Android & iOS</span>
            </div>
          </motion.div>
          <motion.div {...fade} transition={{ ...fade.transition, delay: 0.15 }} className="max-w-md w-full mx-auto lg:mr-0">
            <AiMock />
          </motion.div>
        </div>
      </section>

      {/* STATS */}
      <section className="relative -mt-8 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 rounded-2xl bg-white shadow-xl border border-line divide-x divide-y md:divide-y-0 divide-line overflow-hidden">
            {STATS.map((s) => (
              <div key={s.label} className="p-5 text-center">
                <p className="text-2xl sm:text-3xl font-bold text-primary">{s.value}</p>
                <p className="text-xs sm:text-sm text-ink-muted mt-1">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MITOS AI */}
      <section id="ai" className="scroll-mt-20 max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <motion.div {...fade} className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft text-primary text-xs font-bold px-3 py-1"><HiSparkles /> MITOS AI</span>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold">A personal tutor inside every question</h2>
          <p className="mt-3 text-ink-muted">No waiting for doubt classes. Mitos AI knows the question, the options and your answer — and explains it the way you need.</p>
        </motion.div>
        <div className="mt-12 grid sm:grid-cols-2 gap-5">
          {AI_FEATURES.map((f, i) => (
            <motion.div key={f.title} {...fade} transition={{ ...fade.transition, delay: i * 0.06 }}
              className="rounded-2xl border border-line bg-white p-6 shadow-sm hover:shadow-md hover:border-primary/30 transition">
              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-primary-muted text-white flex items-center justify-center text-xl"><f.icon /></span>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">{f.desc}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {f.chips.map((c) => <span key={c} className="rounded-full bg-primary-soft text-primary text-xs font-semibold px-3 py-1">{c}</span>)}
              </div>
            </motion.div>
          ))}
        </div>
        <motion.div {...fade} className="mt-5 rounded-2xl bg-gradient-to-r from-primary to-primary-muted text-white p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-5">
          <span className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center text-2xl shrink-0"><FiMessageCircle /></span>
          <div className="flex-1">
            <h3 className="text-xl font-bold">Ask about your own preparation</h3>
            <p className="text-white/85 text-sm mt-1">“What's my weakest topic?” · “What's my predicted NEET score?” · “How can I improve my weak areas?” — Mitos AI answers from your own practice and test data.</p>
          </div>
          <a href="/user/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-white text-primary font-bold px-5 py-3 shrink-0 hover:bg-primary-soft">Try Mitos AI <FiArrowRight /></a>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section id="features" className="scroll-mt-20 bg-page py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div {...fade} className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold">Everything from first practice to final rank</h2>
            <p className="mt-3 text-ink-muted">One place for NCERT practice, NEET-pattern tests, ranked test series and analytics that tell you what to do next.</p>
          </motion.div>
          <div className="mt-12 grid md:grid-cols-2 gap-5">
            {PILLARS.map((p, i) => (
              <motion.div key={p.tag} {...fade} transition={{ ...fade.transition, delay: i * 0.06 }} className="rounded-2xl bg-white border border-line p-6 md:p-7 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-primary-soft text-primary flex items-center justify-center text-xl"><p.icon /></span>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">{p.tag}</span>
                </div>
                <h3 className="mt-4 text-xl font-bold leading-snug">{p.title}</h3>
                <ul className="mt-4 space-y-2.5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex gap-2.5 text-sm text-ink">
                      <FiCheck className="text-green-600 mt-0.5 shrink-0" /> <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
          <motion.div {...fade} className="mt-5 grid sm:grid-cols-3 gap-5">
            {[
              [FiXCircle, "Error Book", "Every wrong answer, grouped by chapter and topic — practise until it's cleared."],
              [FiPlayCircle, "Topic videos & notes", "Short explanation videos and PDF notes, right where you practise."],
              [FiZap, "Daily Challenge", "A quick 10-question quiz every day to keep revision going."],
            ].map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl bg-white border border-line p-5 shadow-sm">
                <Icon className="text-primary text-xl" />
                <p className="mt-3 font-bold">{t}</p>
                <p className="mt-1 text-sm text-ink-muted">{d}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
        <motion.h2 {...fade} className="text-3xl md:text-4xl font-bold text-center">How students use Mitos</motion.h2>
        <div className="mt-12 grid md:grid-cols-3 gap-5">
          {STEPS.map((s, i) => (
            <motion.div key={s.title} {...fade} transition={{ ...fade.transition, delay: i * 0.08 }} className="relative rounded-2xl border border-line p-6 bg-white">
              <span className="absolute -top-3 left-6 rounded-full bg-primary text-white text-xs font-bold px-3 py-1">Step {i + 1}</span>
              <s.icon className="text-primary text-2xl mt-2" />
              <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
              <p className="mt-2 text-sm text-ink-muted leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* WITH vs WITHOUT MITOS (illustrative learning curve) */}
      <section className="bg-page py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <motion.div {...fade} className="text-center max-w-2xl mx-auto mb-6">
            <h2 className="text-3xl md:text-4xl font-bold">Small daily steps, big jump in accuracy</h2>
            <p className="mt-3 text-ink-muted">Practising every NCERT line in every format — with AI help on each mistake — compounds week after week.</p>
          </motion.div>
          <ChartComparison title="" data={CHART_DATA} live />
        </div>
      </section>

      {/* APP + PRICING CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 grid lg:grid-cols-2 gap-5">
        <motion.div {...fade} className="rounded-2xl bg-ink text-white p-7 md:p-9 flex flex-col">
          <FiSmartphone className="text-3xl text-amber-300" />
          <h2 className="mt-4 text-2xl md:text-3xl font-bold">Practise anywhere</h2>
          <p className="mt-2 text-white/75">Same account on the web, Android and iPhone — your progress, Error Book and tests stay in sync.</p>
          <div className="mt-6"><StoreButtons light /></div>
        </motion.div>
        <motion.div {...fade} transition={{ ...fade.transition, delay: 0.08 }} className="rounded-2xl bg-gradient-to-br from-primary to-primary-muted text-white p-7 md:p-9 flex flex-col">
          <FiLayers className="text-3xl text-amber-300" />
          <h2 className="mt-4 text-2xl md:text-3xl font-bold">Start free. Upgrade when you're ready.</h2>
          <p className="mt-2 text-white/80">New students get a free Premium trial — no payment details needed. Plans are pay-once with no auto-renewal.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="/user/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-white text-primary font-bold px-5 py-3 hover:bg-primary-soft">Start free trial <FiArrowRight /></a>
            <a href="/plans" className="inline-flex items-center gap-2 rounded-xl border border-white/40 font-semibold px-5 py-3 hover:bg-white/10">View plans</a>
          </div>
        </motion.div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-primary-soft">
        <motion.div {...fade} className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-3xl md:text-4xl font-bold">Your NEET rank is built one question at a time</h2>
          <p className="mt-3 text-ink-muted">Start practising today — with Mitos AI beside you on every question.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <a href="/user/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold px-6 py-3.5">Start your free trial <FiArrowRight /></a>
            <a href="/test-series" className="inline-flex items-center gap-2 rounded-xl border border-primary text-primary font-semibold px-6 py-3.5 hover:bg-white">Explore test series</a>
          </div>
          <p className="mt-5 text-sm text-ink-muted inline-flex items-center gap-1.5"><FiHelpCircle /> Questions? Write to <a className="font-semibold text-primary hover:underline" href="mailto:support@mitoslearning.in">support@mitoslearning.in</a></p>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="bg-ink text-white/70 text-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid gap-8 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
          <div>
            <img src="/images/practice/header-logo.png" alt="Mitos Learning" className="h-9 w-auto bg-white rounded-lg p-1" />
            <p className="mt-3 max-w-xs">NEET preparation with NCERT line-by-line practice, real tests and an AI tutor.</p>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="font-semibold text-white">Product</p>
            <a href="/plans" className="hover:text-white">Plans</a>
            <a href="/test-series" className="hover:text-white">Test Series</a>
            <a href="/user/dashboard" className="hover:text-white">Start practising</a>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="font-semibold text-white">Company</p>
            <a href="/about" className="hover:text-white">About</a>
            <a href="/privacy-policy" className="hover:text-white">Privacy Policy</a>
            <a href="/terms-and-conditions" className="hover:text-white">Terms & Conditions</a>
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="font-semibold text-white">App stores</p>
            <a href="/playstore-terms" className="hover:text-white">Play Store Terms</a>
            <a href="/playstore-privacy" className="hover:text-white">Play Store Privacy</a>
            <a href="/applestore-terms" className="hover:text-white">App Store Terms</a>
            <a href="/applestore-privacy" className="hover:text-white">App Store Privacy</a>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="max-w-6xl mx-auto px-4 sm:px-6 py-5 text-white/60">© {new Date().getFullYear()} Mitos Learning (OPC) Private Limited. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
