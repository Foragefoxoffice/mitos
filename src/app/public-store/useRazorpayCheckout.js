import { useCallback } from "react";

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let scriptPromise = null;

function loadRazorpayScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

/** Loads the Razorpay checkout script once (shared across every use of the
 * hook) and exposes `open(options, {onFailed, onLoadError})` to launch the
 * modal. `onFailed` fires per failed attempt while the modal stays open (the
 * buyer can retry in it); `onLoadError` fires when the modal never opened. */
export default function useRazorpayCheckout() {
  const open = useCallback(async (options, { onFailed, onLoadError = onFailed } = {}) => {
    const ready = await loadRazorpayScript();
    if (!ready || !window.Razorpay) {
      onLoadError?.({
        error: { description: "Couldn't load the payment gateway. Check your connection and try again." },
      });
      return;
    }
    const rzp = new window.Razorpay(options);
    if (onFailed) rzp.on("payment.failed", onFailed);
    rzp.open();
  }, []);

  return { open };
}
