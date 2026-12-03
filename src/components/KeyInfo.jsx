import { FiInfo } from "react-icons/fi";

// "Key Info:" tip box at the top of Practice / Study / Test screens.
// Wording is copied from the mobile app (screens/practice/*, components/Practice/*,
// screens/study/*) so both say the same thing.
export default function KeyInfo({ children, className = "mb-4" }) {
  return (
    <div className={className}>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-primary-soft p-3 md:p-4">
        <div className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full bg-primary">
          <FiInfo className="h-5 w-5 text-white" />
        </div>
        <p className="text-sm md:text-base text-primary">
          <span className="font-semibold">Key Info:</span> {children}
        </p>
      </div>
    </div>
  );
}
