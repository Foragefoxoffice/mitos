import { useEffect, useRef, useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { CheckCircle2, Clock, XCircle, MessageCircle } from "lucide-react";
import { fetchOrderStatus } from "../../utils/publicApi";
import { formatINR, formatDate } from "../../utils/cart";
import { PageLoading } from "./components/PageState";
import { useSubscription } from "../../contexts/SubscriptionContext";

const POLL_INTERVAL_MS = 2000;
const MAX_POLLS = 10;

export default function PaymentResultPage({ variant }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const orderId = searchParams.get("order");
  const reason = searchParams.get("reason");

  const [receipt, setReceipt] = useState(null);
  const [polling, setPolling] = useState(variant !== "failed" && Boolean(orderId));
  const [pollsDone, setPollsDone] = useState(0);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (variant === "failed" || !orderId) return;

    let timer;
    let attempts = 0;

    const poll = async () => {
      try {
        const data = await fetchOrderStatus(orderId);
        if (cancelledRef.current) return;
        setReceipt(data);

        if (data.state === "FULFILLED") {
          setPolling(false);
          if (variant === "pending") {
            navigate(`/payment/success?order=${orderId}`, { replace: true });
          }
          return;
        }

        attempts += 1;
        setPollsDone(attempts);
        if (data.state === "FAILED") {
          setPolling(false);
          return;
        }
        if (attempts >= MAX_POLLS) {
          setPolling(false);
          return;
        }
        timer = setTimeout(poll, POLL_INTERVAL_MS);
      } catch {
        if (cancelledRef.current) return;
        attempts += 1;
        setPollsDone(attempts);
        if (attempts >= MAX_POLLS) {
          setPolling(false);
          return;
        }
        timer = setTimeout(poll, POLL_INTERVAL_MS);
      }
    };

    poll();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, variant]);

  if (variant === "failed") {
    return <FailedView reason={reason} />;
  }

  if (!orderId) {
    return (
      <Center>
        <p className="text-ink-muted">We couldn't find that order.</p>
        <Link to="/plans" className="mt-4 inline-block text-accent font-semibold hover:underline">
          Browse plans
        </Link>
      </Center>
    );
  }

  if (!receipt && polling) {
    return <PageLoading label="Confirming your payment..." />;
  }

  if (receipt?.state === "FULFILLED") {
    return <FulfilledView receipt={receipt} />;
  }

  // Polling exhausted, or state is PENDING/PAID with no more retries left.
  return (
    <Center>
      <Clock className="w-10 h-10 text-amber-500" />
      <h1 className="mt-4 text-xl font-bold text-ink">Payment received, activating</h1>
      <p className="mt-2 text-ink-muted max-w-sm">
        Don't pay again &mdash; we'll WhatsApp you the moment your purchase is ready.
      </p>
      {pollsDone > 0 && (
        <p className="mt-1 text-xs text-ink-muted">This can take a minute. You can safely close this page.</p>
      )}
    </Center>
  );
}

function FulfilledView({ receipt }) {
  const appStoreUrl = import.meta.env.VITE_APPSTORE_URL;
  const { checkStatus } = useSubscription() || {};
  const isLoggedIn = (() => { try { return !!localStorage.getItem("token"); } catch { return false; } })();

  // Already logged in on this browser: pull the new premium status now,
  // otherwise the route guard keeps blocking until a reload.
  useEffect(() => {
    if (isLoggedIn) checkStatus?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  return (
    <Center>
      <CheckCircle2 className="w-12 h-12 text-green-500" />
      <h1 className="mt-4 text-2xl font-bold text-ink">Payment successful</h1>
      <p className="mt-2 text-ink-muted">You're all set.</p>

      <div className="mt-6 w-full max-w-sm rounded-2xl border border-line p-5 text-left">
        <ul className="space-y-2">
          {(receipt.items || []).map((item, i) => (
            <li key={i} className="flex items-center justify-between text-sm">
              <span className="text-ink">{item.title}</span>
              {item.expiresAt && <span className="text-ink-muted">until {formatDate(item.expiresAt)}</span>}
            </li>
          ))}
        </ul>
        <div className="mt-4 pt-4 border-t border-line flex items-center justify-between">
          <span className="text-sm font-medium text-ink-muted">Amount paid</span>
          <span className="text-lg font-bold text-primary">{formatINR(receipt.amountPaid)}</span>
        </div>
      </div>

      {isLoggedIn ? (
        <p className="mt-6 text-sm text-ink-muted max-w-sm">Your purchase is active on this account.</p>
      ) : (
        <p className="mt-6 text-sm text-ink-muted max-w-sm">
          Log in with <span className="font-semibold text-ink">{receipt.maskedPhone}</span> using WhatsApp OTP.
        </p>
      )}

      <div className="mt-4 flex flex-col sm:flex-row items-center gap-3">
        {isLoggedIn ? (
          <>
          <Link to="/user/dashboard" className="rounded-xl bg-primary text-white font-semibold px-6 py-3">
            Go to dashboard
          </Link>
          {(receipt.items || []).some((i) => String(i.type).startsWith("TS_")) && (
            <Link to="/user/test-series" className="rounded-xl border border-line text-primary font-semibold px-6 py-3 hover:bg-primary-soft">
              Go to Test Series
            </Link>
          )}
          </>
        ) : (
          <Link to="/login" className="rounded-xl bg-primary text-white font-semibold px-6 py-3">
            Log in on web
          </Link>
        )}
        <a
          href="https://play.google.com/store/apps/details?id=com.mitoslearning"
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-line text-ink font-semibold px-6 py-3"
        >
          Get it on Play Store
        </a>
        {appStoreUrl && (
          <a
            href={appStoreUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-line text-ink font-semibold px-6 py-3"
          >
            Download on the App Store
          </a>
        )}
      </div>
    </Center>
  );
}

function FailedView({ reason }) {
  const supportNumber = import.meta.env.VITE_SUPPORT_WHATSAPP;
  const [retryUrl, setRetryUrl] = useState("/plans");

  useEffect(() => {
    try {
      const last = sessionStorage.getItem("lastCheckoutUrl");
      if (last) setRetryUrl(last);
    } catch {
      // ignore
    }
  }, []);

  return (
    <Center>
      <XCircle className="w-12 h-12 text-red-500" />
      <h1 className="mt-4 text-2xl font-bold text-ink">Payment failed</h1>
      <p className="mt-2 text-ink-muted max-w-sm">{reason || "Something went wrong with your payment."}</p>

      <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
        <Link to={retryUrl} className="rounded-xl bg-primary text-white font-semibold px-6 py-3">
          Try again
        </Link>
        {supportNumber && (
          <a
            href={`https://wa.me/${supportNumber}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-line text-ink font-semibold px-6 py-3"
          >
            <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
          </a>
        )}
      </div>
    </Center>
  );
}

function Center({ children }) {
  return (
    <div className="max-w-md mx-auto px-4 py-16 sm:py-24 flex flex-col items-center text-center">{children}</div>
  );
}
