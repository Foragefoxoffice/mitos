const TONES = {
  neutral: "bg-gray-100 text-ink",
  primary: "bg-primary-soft text-primary",
  success: "bg-green-100 text-green-700",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
};

export default function Badge({ tone = "neutral", className = "", children }) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${TONES[tone] || TONES.neutral} ${className}`}>
      {children}
    </span>
  );
}
