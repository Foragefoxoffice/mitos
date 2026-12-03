import { Outlet, NavLink, Link } from "react-router-dom";
import { useMemo } from "react";

// Plans / Test Series as switchable tabs (pill segmented control, same look
// as the dashboard tabs) so it's obvious the two pages can be switched.
const navLinkClass = ({ isActive }) =>
  `px-4 sm:px-6 py-2 rounded-full text-sm sm:text-base font-semibold whitespace-nowrap transition-colors ${
    isActive ? "bg-primary text-white shadow-sm" : "text-primary hover:bg-white"
  }`;

export default function StoreLayout() {
  const isLoggedIn = useMemo(() => {
    try {
      return Boolean(localStorage.getItem("token"));
    } catch {
      return false;
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-ink">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <img
              src="/images/practice/header-logo.png"
              alt="MITOS LEARNING"
              referrerPolicy="no-referrer"
              className="h-9 w-auto"
            />
          </Link>

          <nav className="inline-flex items-center gap-1 rounded-full bg-primary-soft p-1" aria-label="Store sections">
            <NavLink to="/plans" className={navLinkClass}>
              Plans
            </NavLink>
            <NavLink to="/test-series" className={navLinkClass}>
              Test Series
            </NavLink>
          </nav>

          {isLoggedIn ? (
            <Link
              to="/user/dashboard"
              className="hidden sm:inline-flex items-center rounded-full border border-primary text-primary font-semibold text-sm px-4 py-2 hover:bg-primary-soft transition-colors"
            >
              My account
            </Link>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center rounded-xl bg-primary text-white font-semibold text-sm px-4 py-2 hover:bg-primary-hover transition-colors"
            >
              Login
            </Link>
          )}
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-muted">
          <span>&copy; {new Date().getFullYear()} Mitos Learning. All rights reserved.</span>
          <div className="flex items-center gap-5">
            <Link to="/about" className="hover:text-primary">About</Link>
            <Link to="/privacy-policy" className="hover:text-primary">Privacy</Link>
            <Link to="/terms-and-conditions" className="hover:text-primary">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
