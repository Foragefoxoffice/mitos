// EN | हिं switch (Hindi translations are pre-generated; missing ones show English).
export default function LanguageToggle({ language, onChange, loading = false }) {
  return (
    <div className="inline-flex items-center rounded-full bg-primary-soft p-0.5 text-sm font-semibold" role="group" aria-label="Question language">
      {[["en", "EN"], ["hi", "हिं"]].map(([code, label]) => (
        <button key={code} type="button" aria-pressed={language === code} onClick={() => onChange(code)}
          className={`px-3 py-1 rounded-full transition-colors ${language === code ? "bg-primary text-white" : "text-primary hover:bg-white"}`}>
          {label}
        </button>
      ))}
      {loading && <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse mx-2" aria-label="Loading translation" />}
    </div>
  );
}
