import { useState } from "react";
import PhysicalCopyModal from "./PhysicalCopyModal";
import TSPayModal from "./TSPayModal";
import { FiLock } from "react-icons/fi";
import { Modal, Button } from "../../../components/ui";
import { formatINR } from "../../../utils/cart";

// "Unlock this test" — e-test for this package or the bundle (TSPayModal,
// with a test-series coupon box like the app), or printed copy + e-test.
export default function BuyModal({ open, onClose, pkg, bundle, onPurchased }) {
  const [physicalOpen, setPhysicalOpen] = useState(false);
  const [payFor, setPayFor] = useState(null); // "package" | "bundle"
  if (!pkg) return null;
  const hasPhysical = Number(pkg.physicalPrice) > 0;
  const showMrp = pkg.mrp && Number(pkg.mrp) > Number(pkg.price);
  return (
    <Modal open={open} onClose={onClose} size="sm" title="Unlock this test series">
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-primary-soft flex items-center justify-center">
          <FiLock className="text-primary text-2xl" />
        </div>
        <p className="font-semibold text-ink">{pkg.title}</p>
        <p className="mt-1">
          <span className="text-2xl font-bold text-primary">{formatINR(pkg.price)}</span>
          {showMrp && <span className="ml-2 text-sm text-ink-muted line-through">{formatINR(pkg.mrp)}</span>}
        </p>
        <p className="text-xs text-ink-muted mt-2">E-test access{hasPhysical ? " — or get the printed copy delivered too." : "."}</p>
      </div>
      <div className="mt-5 space-y-2">
        <button type="button" onClick={() => setPayFor("package")}
          className="flex items-center justify-center w-full rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold py-3">
          Buy this package
        </button>
        {hasPhysical && (
          <button type="button" onClick={() => setPhysicalOpen(true)}
            className="flex items-center justify-center w-full rounded-xl border border-primary text-primary font-semibold py-3 hover:bg-primary-soft">
            Printed copy + e-test ({formatINR(pkg.physicalPrice)})
          </button>
        )}
        {bundle && (
          <button type="button" onClick={() => setPayFor("bundle")}
            className="flex items-center justify-center w-full rounded-xl border border-line text-primary font-semibold py-3 hover:bg-primary-soft">
            Get all test series ({formatINR(bundle.price)})
          </button>
        )}
        <Button variant="ghost" fullWidth onClick={onClose}>Not now</Button>
      </div>
      <TSPayModal open={!!payFor} pkg={payFor === "package" ? pkg : null} bundle={bundle}
        onClose={() => setPayFor(null)}
        onPurchased={() => { onPurchased?.(); }} />
      <PhysicalCopyModal open={physicalOpen} pkg={pkg}
        onClose={() => setPhysicalOpen(false)}
        onPurchased={() => { onPurchased?.(); }} />
    </Modal>
  );
}
