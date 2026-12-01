import { Link } from "react-router-dom";
import { FiCompass } from "react-icons/fi";

// Shown for any address the app doesn't know (used to render a blank page).
export default function NotFoundPage({ inLayout = false }) {
  const home = (() => { try { return localStorage.getItem("token") ? "/user/dashboard" : "/"; } catch { return "/"; } })();
  return (
    <div className={`${inLayout ? "py-16" : "min-h-screen bg-page"} flex items-center justify-center px-4`}>
      <div className="bg-surface border border-line rounded-xl shadow-sm max-w-sm w-full p-8 text-center">
        <FiCompass className="mx-auto text-4xl text-primary mb-3" />
        <h1 className="text-xl font-bold text-ink mb-1">Page not found</h1>
        <p className="text-sm text-ink-muted mb-6">This address doesn&apos;t exist. Check the link, or go back home.</p>
        <Link to={home} className="inline-flex items-center justify-center w-full rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold py-2.5">
          Go home
        </Link>
      </div>
    </div>
  );
}
