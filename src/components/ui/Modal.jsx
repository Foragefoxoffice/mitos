import { useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { IoClose } from "react-icons/io5";

// Shared popup. Escape / overlay click close it only when `dismissible`
// (pass dismissible={false} for confirmations that must be answered, e.g.
// test submit). Content scrolls inside on short screens.
const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-2xl" };

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  dismissible = true,
  size = "md",
  showClose = true,
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open || !dismissible) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dismissible, onClose]);

  if (!open) return null;

  // Portal to <body>: a transformed/animated parent would otherwise trap a
  // position:fixed popup inside itself.
  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-4"
      onClick={() => { if (dismissible) onClose?.(); }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={`bg-surface rounded-2xl shadow-xl w-full ${SIZES[size] || SIZES.md} max-h-[90vh] flex flex-col`}
      >
        {(title || (dismissible && showClose)) && (
          <div className="flex items-start justify-between gap-3 px-5 pt-5">
            {title ? <h2 id={titleId} className="text-lg font-bold text-ink">{title}</h2> : <span />}
            {dismissible && showClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="shrink-0 w-8 h-8 rounded-full text-ink-muted hover:bg-primary-soft hover:text-primary flex items-center justify-center"
              >
                <IoClose className="text-xl" />
              </button>
            )}
          </div>
        )}
        <div className="px-5 py-4 overflow-y-auto">{children}</div>
        {footer && <div className="px-5 pb-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
