import { FiCheck, FiGift } from "react-icons/fi";
import { Button } from "../ui";

// Body of the trial offer (used by PremiumPopup). Shows a success state after starting.
export default function TrialOfferContent({ offer, onClose, onPlans }) {
  if (offer.started) {
    return (
      <div className="text-center py-2">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-2xl"><FiCheck /></div>
        <h2 className="text-2xl font-bold text-ink mb-1">Your free trial is active 🎉</h2>
        <p className="text-sm text-ink-muted mb-5">Enjoy {offer.days} days of full Premium access.</p>
        <Button fullWidth onClick={onClose}>Start learning</Button>
      </div>
    );
  }
  return (
    <>
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary-soft flex items-center justify-center">
          <FiGift className="text-primary text-2xl" />
        </div>
        <h2 className="text-2xl font-bold text-ink mb-1">{offer.copy.title}</h2>
        <p className="text-sm font-semibold text-ink">{offer.copy.boldLine}</p>
        <p className="text-sm text-ink-muted mb-4">{offer.subLine}</p>
      </div>
      <ul className="space-y-2 mb-5">
        {offer.copy.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-ink">
            <FiCheck className="text-green-600 mt-0.5 shrink-0" /><span>{f}</span>
          </li>
        ))}
      </ul>
      {offer.error && <p className="text-sm text-red-600 mb-2 text-center" role="alert">{offer.error}</p>}
      <Button fullWidth loading={offer.starting} onClick={offer.start}>{offer.copy.buttonText}</Button>
      <Button variant="ghost" fullWidth className="mt-2" onClick={onPlans}>View premium plans</Button>
    </>
  );
}
