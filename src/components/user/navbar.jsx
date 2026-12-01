"use client";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaTelegramPlane } from "react-icons/fa";
import { useTrialOffer } from "../trial/useTrialOffer";
import PremiumPopup from "../PremiumPopup";
import UserDropdown from "../UserDropdown";
import { useSubscription } from "../../contexts/SubscriptionContext";
import { getMe, fetchMyNotifications, fetchAppSettings } from "../../utils/api";
import { FiBell } from "react-icons/fi";

const UserComponent = () => {
  const [role, setRole] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // ✅ Use centralized user data from context
  const { userData, getDaysRemaining } = useSubscription();
  const [user, setUser] = useState(userData);

  useEffect(() => {
    setRole(localStorage.getItem("role"));
  }, []);


  useEffect(() => {
    const fetchUserData = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setUser(null);
        localStorage.removeItem("user");
        return null;
      }

      const response = await getMe();
      const data = response.data;

      // Cache user data in state and localStorage
      setUser(data);
      localStorage.setItem("user", JSON.stringify(data));

      return data;
    };

    fetchUserData();
  }, []);
  // Unread count: re-checked on every page change, so reading notifications
  // clears the badge without a reload. Goes through the API client (token refresh).
  const { pathname } = useLocation();
  useEffect(() => {
    let alive = true;
    if (!localStorage.getItem("token")) return undefined;
    fetchMyNotifications()
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.notifications || [];
        if (alive) setUnreadCount(list.filter((n) => !n.read).length);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [pathname]);

  // Telegram community link from admin settings (app header parity)
  const [telegram, setTelegram] = useState(null);
  useEffect(() => {
    fetchAppSettings().then((st) => setTelegram(st?.telegram_link || null)).catch(() => {});
  }, []);

  // Never-trialled free students get "Start free trial" instead of "Upgrade"
  const trial = useTrialOffer();
  const [trialOpen, setTrialOpen] = useState(false);

  // ... (getStatusBadge remains same) ...
  const getStatusBadge = () => {
    // Use user status from context
    const status = userData?.status ? userData.status.toUpperCase() : null;
    if (!status) return null;

    let colorClass = "bg-gray-100 text-gray-800"; // default REGISTERED
    let text = status;

    if (status === 'TRIALED' || status === 'TRIAL') {
      const daysLeft = getDaysRemaining();
      if (daysLeft <= 0) {
        // Same tones as components/ui/Badge
      colorClass = "bg-red-100 text-red-700";
        text = "TRIAL ENDED";
      } else {
        colorClass = "bg-amber-100 text-amber-800";
        text = "TRIAL ACTIVE";
      }
    } else if (status === 'PREMIUM') {
      colorClass = "bg-primary-soft text-primary";
      text = "PREMIUM";
    } else {
      colorClass = "bg-gray-100 text-ink";
      text = "REGISTERED";
    }

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide ${colorClass}`}>
        {text}
      </span>
    );
  };

  const status = userData?.status ? userData.status.toUpperCase() : 'REGISTERED';

  return (
    <div className="flex justify-between items-center w-full px-4">
      <div></div>
      <div className="flex items-center gap-4">
        {role !== 'guest' && (
          <>
            {getStatusBadge()}

            {trial.eligible && !trial.started ? (
              <button type="button" onClick={() => setTrialOpen(true)}
                className="hidden sm:inline-flex items-center justify-center px-4 py-1.5 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition-colors">
                Start free trial
              </button>
            ) : (status === 'REGISTERED' || status === 'TRIALED' || status === 'TRIAL') && (
              <Link
                to="/plans"
                className="hidden sm:inline-flex items-center justify-center px-4 py-1.5 text-sm font-semibold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition-colors"
              >
                Upgrade Now
              </Link>
            )}

            {telegram && (
              <a href={telegram} target="_blank" rel="noopener noreferrer" title="Join our Telegram"
                className="p-2 text-ink-muted hover:text-accent transition-colors" aria-label="Telegram">
                <FaTelegramPlane size={19} />
              </a>
            )}

            {/* Notification Bell */}
            <Link to="/user/notifications" className="relative p-2 text-ink-muted hover:text-primary transition-colors">
              <FiBell size={20} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-600 text-white text-[10px] font-bold rounded-full border-2 border-white flex items-center justify-center">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>
            {trialOpen && <PremiumPopup onClose={() => setTrialOpen(false)} />}
          </>
        )}

        {role === 'guest' ? (
          <a
            href="/login"
            className="inline-block px-6 py-2 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl shadow-sm transition-colors"
          >
            Login
          </a>
        ) : (
          <UserDropdown user={userData} />
        )}
      </div>
    </div>
  );
};
export default UserComponent;