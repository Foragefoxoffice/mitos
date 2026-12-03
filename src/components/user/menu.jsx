import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PremiumPopup from "../PremiumPopup";
import {
  FiHome,
  FiTrendingUp,
  FiAward,
  FiHeart,
  FiHelpCircle,
  FiBell,
  FiSettings,
  FiMenu,
  FiX,
  FiTarget,
  FiClipboard,
  FiXCircle,
  FiMessageCircle,
  FiBookOpen,
  FiEdit3,
} from "react-icons/fi";
import { getMe } from "../../utils/api";
import { MdQuiz } from "react-icons/md";
import { accessFromUser } from "../../utils/subscriptionStatus";

const navItems = [
  {
    title: "Menus",
    items: [
      {
        title: "Home",
        icon: <FiHome size={18} />,
        href: "/user/dashboard",
        exact: true, // Practice / Test have their own items now
        allowedRoles: ["guest", "user", "admin"],
      },
      {
        title: "Practice",
        icon: <FiBookOpen size={18} />,
        href: "/user/dashboard/practice/subjects",
        match: "/user/dashboard/practice",
        allowedRoles: ["guest", "user", "admin"],
      },
      {
        title: "Test",
        icon: <FiEdit3 size={18} />,
        href: "/user/dashboard/test/portions",
        match: "/user/dashboard/test/",
        allowedRoles: ["guest", "user", "admin"],
      },
      {
        title: "Test Series",
        icon: <MdQuiz size={18} />,
        href: "/user/test-series",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Ask Mitos AI",
        icon: <FiMessageCircle size={18} />,
        href: "/user/dashboard?ai=1",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Free Materials",
        icon: <FiAward size={18} />,
        href: "/user/free-materials",
        allowedRoles: ["guest", "user", "admin"],
      },
      {
        title: "Error Book",
        icon: <FiXCircle size={18} />,
        href: "/user/error-book",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "My Tests",
        icon: <FiClipboard size={18} />,
        href: "/user/my-tests",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Mark Booster",
        icon: <FiTrendingUp size={18} />,
        href: "/user/progress",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Score Predictor",
        icon: <FiTarget size={18} />,
        href: "/user/neet-score-predictor",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Leader Board",
        icon: <FiAward size={18} />,
        href: "/user/leaderboard",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Favorites",
        icon: <FiHeart size={18} />,
        href: "/user/favorites",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "FAQ's",
        icon: <FiHelpCircle size={18} />,
        href: "/user/faq",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Notifications",
        icon: <FiBell size={18} />,
        href: "/user/notifications",
        allowedRoles: ["user", "admin"],
      },
      {
        title: "Settings",
        icon: <FiSettings size={18} />,
        href: "/user/settings",
        allowedRoles: ["user", "admin"],
      },
    ],
  },
];



// ... (navItems def) ...

const Menu = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // const { isPremium, subscriptionStatus } = useSubscription(); // Removed Context usage
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [userRole, setUserRole] = useState("guest");
  const [user, setUser] = useState(null); // Local user state
  const [showPremiumPopup, setShowPremiumPopup] = useState(false);

  const handlePremiumClick = (e) => {
    e.preventDefault();
    setShowPremiumPopup(true);
  };

  useEffect(() => {
    const role = localStorage.getItem("role") || "guest";
    setUserRole(role);

    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Fetch updated user status from DB
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []); // Run once on mount

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  // item.match: path prefix for items whose link is a sub-page (Practice →
  // /user/dashboard/practice/...); item.exact: only that exact path (Home).
  const isActive = (href, item = {}) => {
    const path = location.pathname;
    if (item.match) return path.startsWith(item.match);
    if (item.exact) return path === href || path === `${href}/`;
    return path === href || path.startsWith(`${href}/`);
  };

  return (
    <>
      {/* Mobile menu button */}
      {isMobile && (
        <div
          className={`md:hidden fixed left-4 z-80 ${isMobileMenuOpen ? "top-2 left-[15rem]" : "relative"
            }`}
        >
          <button
            onClick={toggleMobileMenu}
            className="p-2 rounded-xl bg-primary text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>
      )}

      {/* Sidebar */}
      <div
        className={`
          ${isMobile ? "fixed inset-y-0 left-0 z-70 transform" : "relative"}
          ${isMobileMenuOpen
            ? "translate-x-0 w-[80%] sidebar"
            : "-translate-x-full"
          }
          md:translate-x-0 transition-transform duration-300 ease-in-out
          text-white h-screen overflow-y-auto md:h-auto md:overflow-visible
        `}
      >
        <div className="space-y-1 pt-16 md:pt-6">
          {navItems.map((navGroup) => (
            <div key={navGroup.title} className="overflow-hidden">
              <div className="py-1">
                {navGroup.items.map((item) => {
                  let isAllowed = item.allowedRoles.includes(userRole);

                  // EXTRA RESTRICTION FOR 'REGISTERED' USERS (Not Premium/Trial)
                  // Use DB status
                  // Expired trial = not premium (utils/subscriptionStatus.js).
                  const isPremiumOrTrial = accessFromUser(user).isPremium;

                  // If registered (not premium/trial), only allow 'Home' and 'Free Materials'
                  if (!isPremiumOrTrial && userRole !== 'guest') {
                    // Test Series is its own product (free first test) — open to every logged-in student
                    // Practice / Test: same as the Home tabs (free questions open, premium ones gated inside)
                    const alwaysOpen = ["/user/dashboard", "/user/dashboard/practice/subjects", "/user/dashboard/test/portions", "/user/free-materials", "/user/test-series"];
                    if (!alwaysOpen.includes(item.href)) {
                      isAllowed = false;
                    }
                  }

                  return isAllowed ? (
                    <a
                      key={item.title}
                      href={item.href}
                      onClick={() => {
                        if (isMobile) setIsMobileMenuOpen(false);
                      }}
                      className={`flex items-center gap-3 py-3 px-3 mb-2 rounded-xl group
                        transition-colors duration-200
                        ${isActive(item.href, item)
                          ? "bg-white font-bold"
                          : "hover:bg-white/10"
                        }
                      `}
                    >
                      <span className={isActive(item.href, item) ? "text-primary" : "text-white/85 group-hover:text-white"}>
                        {item.icon}
                      </span>
                      <span className={isActive(item.href, item) ? "text-primary font-bold" : "text-white/85 group-hover:text-white"}>
                        {item.title}
                      </span>
                    </a>
                  ) : (
                    <button
                      key={item.title}
                      onClick={handlePremiumClick}
                      className={`w-full navbutton flex justify-baseline gap-2 items-center py-3 mb-2 px-3 rounded-xl group
                        transition-colors duration-200 ${isActive(item.href, item)
                          ? "bg-white text-primary"
                          : "text-white hover:bg-white/10"
                        } 
                        ${isMobileMenuOpen ? " mx-2 w-[90%]" : " mx-0"}
                        opacity-50`}
                    >
                      <span className="text-white text-[12px]">{item.icon}</span>
                      <span className="text-white text-[13px]">
                        {item.title}
                        <span className="ml-2 text-xs text-amber-300">
                          (Locked)
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Premium Popup */}
      {showPremiumPopup && (
        <PremiumPopup onClose={() => setShowPremiumPopup(false)} />
      )}

      {/* Overlay for mobile */}
      {isMobile && isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-60 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
};

export default Menu;
