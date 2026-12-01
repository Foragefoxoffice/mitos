import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { formatINR, formatDate, checkoutUrl } from "../../../utils/cart";

export default function PlanCard({ plan, highlight = false }) {
  return (
    <div
      className={`relative flex flex-col rounded-2xl p-6 sm:p-7 transition-transform ${
        highlight
          ? "bg-gradient-to-b from-primary-muted to-primary text-white shadow-xl shadow-primary-muted/25"
          : "bg-white border border-line"
      }`}
    >
      {highlight && (
        <span className="absolute -top-3 left-6 bg-amber-400 text-primary text-xs font-bold px-3 py-1 rounded-full">
          Best value
        </span>
      )}

      <h3 className={`text-lg font-semibold ${highlight ? "text-white" : "text-ink"}`}>
        {plan.title}
      </h3>
      {plan.expiresAt && (
        <p className={`mt-1 text-sm ${highlight ? "text-white/75" : "text-ink-muted"}`}>
          Access until {formatDate(plan.expiresAt)}
        </p>
      )}

      <div className="mt-6 flex items-baseline gap-2">
        <span className={`text-4xl font-bold tracking-tight ${highlight ? "text-white" : "text-ink"}`}>
          {formatINR(plan.finalPrice)}
        </span>
        {plan.mrp > plan.finalPrice && (
          <span className={`text-base line-through ${highlight ? "text-white/60" : "text-ink-muted"}`}>
            {formatINR(plan.mrp)}
          </span>
        )}
      </div>
      {plan.offerPercent > 0 && (
        <span
          className={`mt-2 inline-block w-fit text-xs font-bold px-2.5 py-1 rounded-full ${
            highlight ? "bg-white/15 text-white" : "bg-primary-soft text-primary"
          }`}
        >
          {plan.offerPercent}% off
        </span>
      )}

      <Link
        to={checkoutUrl({ plan: plan.code })}
        className={`mt-7 inline-flex items-center justify-center gap-2 rounded-full font-semibold px-5 py-3 transition-colors ${
          highlight
            ? "bg-white text-primary hover:bg-white/90"
            : "bg-primary text-white hover:bg-primary-hover"
        }`}
      >
        Choose this plan <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
