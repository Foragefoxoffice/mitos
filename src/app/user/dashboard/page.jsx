// Dashboard.js
import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { TbBulb } from "react-icons/tb";
import { LuNotebookPen } from "react-icons/lu";
import { RiBook2Line } from "react-icons/ri";
import { FiSearch, FiX } from "react-icons/fi";
import { MdQuiz } from "react-icons/md";

/* ----------------------- reusable search ----------------------- */
const SearchBar = ({ value, onChange, placeholder = "Search..." }) => (
  <div className="relative w-full max-w-xs md:max-w-md">
    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-line bg-surface focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary text-ink placeholder:text-ink-muted"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange("")}
        className="absolute right-3 top-1/2 -translate-y-1/2"
        aria-label="Clear search"
      >
        <FiX className="text-ink-muted" />
      </button>
    )}
  </div>
);

/* ----------------------- profile completion modal ----------------------- */
// Required step (phone + class), so the popup can't be dismissed.
const ProfileCompletionModal = ({
  open,
  values,
  setValues,
  onSubmit,
  submitting,
  error,
  errors = {},
  onValidate,
}) => {
  // Hooks first — this used to return before useState (rules-of-hooks bug).
  const [touched, setTouched] = useState({
    phoneNumber: false,
    className: false,
  });

  if (!open) return null;

  const classOptions = [
    { label: "Select class…", value: "" },
    { label: "Class 11", value: "CLASS_11" },
    { label: "Class 12", value: "CLASS_12" },
    { label: "Repeater", value: "REPEATER" },
  ];

  const phoneInvalid =
    !!errors.phoneNumber && (touched.phoneNumber || submitting);
  const classInvalid = !!errors.className && (touched.className || submitting);

  const setTouchedField = (k) =>
    setTouched((t) => ({ ...t, [k]: true }));

  const handlePhoneChange = (e) => {
    const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, 10);
    setValues((v) => ({ ...v, phoneNumber: onlyDigits }));
    onValidate && onValidate({ ...values, phoneNumber: onlyDigits });
  };

  const handleClassChange = (e) => {
    const val = e.target.value;
    setValues((v) => ({ ...v, className: val }));
    onValidate && onValidate({ ...values, className: val });
  };

  return (
    <Modal open={open} dismissible={false} title="Complete your profile" size="md">
      <p className="text-sm text-ink-muted mb-4">
        Please add your mobile number and class to continue.
      </p>
      <div className="space-y-4">
        <Field id="profile-phone" label="Mobile number (India)" error={phoneInvalid ? errors.phoneNumber : null}>
          <input
            id="profile-phone"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile (starts with 6–9)"
            className={`${inputClass} ${phoneInvalid ? "border-red-500 focus:ring-red-300" : ""}`}
            value={values.phoneNumber}
            onChange={handlePhoneChange}
            onBlur={() => setTouchedField("phoneNumber")}
          />
        </Field>

        <Field id="profile-class" label="Class" error={classInvalid ? errors.className : null}>
          <Select
            id="profile-class"
            invalid={classInvalid}
            value={values.className}
            onChange={(value) => handleClassChange({ target: { value } })}
            onBlur={() => setTouchedField("className")}
            options={classOptions.filter((o) => o.value)}
            placeholder="Select class…"
          />
        </Field>

        {error ? <p className="text-sm text-red-600" role="alert">{error}</p> : null}

        <Button fullWidth onClick={onSubmit} loading={submitting}>
          {submitting ? "Saving..." : "Save & continue"}
        </Button>
      </div>
    </Modal>
  );
};

import { useSubscription } from "../../../contexts/SubscriptionContext";
import PremiumPopup from "../../../components/PremiumPopup";
import BannerComponent from "../../../components/user/BannerComponent";
import DailyChallengeCard from "../test-series/DailyChallengeCard";
import AskAiCard from "../../../components/ai/AskAiCard";
import ContinuePracticeCard from "../../../components/ContinuePracticeCard";
import TrialBanner from "../../../components/trial/TrialBanner";
import ImprovementPlanPopup from "../../../components/ImprovementPlanPopup";
import { Modal, Field, Button, inputClass, Select, BackButton } from "../../../components/ui";

/* ----------------------- main dashboard ----------------------- */
export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isPremium, subscriptionStatus } = useSubscription();
  const [openPremiumPopup, setOpenPremiumPopup] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // profile state
  const [user, setUser] = useState(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileValues, setProfileValues] = useState({
    phoneNumber: "",
    className: "",
  });
  const [profileErrors, setProfileErrors] = useState({
    phoneNumber: "",
    className: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");

  const validateProfile = (vals) => {
    const errors = { phoneNumber: "", className: "" };
    const phone = (vals.phoneNumber || "").replace(/\D/g, "");
    if (!phone) errors.phoneNumber = "Mobile number is required.";
    else if (!/^[6-9]\d{9}$/.test(phone))
      errors.phoneNumber = "Enter a valid Indian mobile.";
    if (!vals.className) errors.className = "Please select your class.";
    return { errors, isValid: !errors.phoneNumber && !errors.className };
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    (async () => {
      try {
        const res = await fetch("https://mitoslearning.in/api/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch user profile");
        const data = await res.json();
        const u = data?.user ?? data;
        setUser(u);

        setProfileValues({
          phoneNumber: u?.phoneNumber ? String(u.phoneNumber).slice(0, 10) : "",
          className: u?.className ?? "",
        });

        const phoneOk = !!u?.phoneNumber;
        const classOk = !!u?.className;
        setShowProfileModal(!(phoneOk && classOk));
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  const handleSaveProfile = async () => {
    const { errors, isValid } = validateProfile(profileValues);
    setProfileErrors(errors);
    if (!isValid) {
      setProfileError("Please fix the highlighted fields.");
      return;
    }

    try {
      setSavingProfile(true);
      const token = localStorage.getItem("token");
      const fd = new FormData();
      fd.append("phoneNumber", profileValues.phoneNumber);
      fd.append("className", profileValues.className);

      const res = await fetch(
        `https://mitoslearning.in/api/users/update-profile/${user.id}`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        }
      );

      if (!res.ok) throw new Error("Failed to update profile");

      setUser((u) => ({
        ...(u || {}),
        phoneNumber: profileValues.phoneNumber,
        className: profileValues.className,
      }));
      setShowProfileModal(false);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const tabDetails = {
    practice: {
      label: "Practice",
      icon: <TbBulb className="inline mr-1" />,
      path: "/user/dashboard/practice/subjects",
    },
    test: {
      label: "Test",
      icon: <LuNotebookPen className="inline mr-1" />,
      path: "/user/dashboard/test/portions",
    },
    testSeries: {
      label: "Test Series",
      icon: <MdQuiz className="inline mr-1" />,
      path: "/user/dashboard/test-series",
    },
    study: {
      label: "Study Material",
      icon: <RiBook2Line className="inline mr-1" />,
      path: "/user/dashboard/study/subjects",
    },
  };

  const getActiveTabFromUrl = () => {
    if (location.pathname.includes("/test-series")) return "testSeries"; // before "/test"
    if (location.pathname.includes("/practice")) return "practice";
    if (location.pathname.includes("/test")) return "test";
    if (location.pathname.includes("/study")) return "study";
    return "practice";
  };
  const activeTab = getActiveTabFromUrl();
  // Back only once the student has gone inside a tab (chapters, topics, …);
  // on Home and on each tab's first screen there's nowhere to go back to.
  const atTabRoot = ["/user/dashboard", ...Object.values(tabDetails).map((t) => t.path)]
    .includes(location.pathname.replace(/\/+$/, ""));

  // New screen inside Home → start at the top, tab bar first.
  const rootRef = useRef(null);
  useEffect(() => {
    let el = rootRef.current?.parentElement;
    while (el && el !== document.body) {
      const oy = getComputedStyle(el).overflowY;
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight) { el.scrollTo({ top: 0 }); break; }
      el = el.parentElement;
    }
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  return (
    <div className="pt-6" ref={rootRef}>
      {/* Home cards only on Home / a tab's first screen. Once the student
          goes inside (chapters, topics…) only the tab bar stays on top. */}
      {atTabRoot && (
        <>
          {/* Home banners (admin "HOME" section) — dashboard only */}
          <BannerComponent section="HOME" />
          {/* Today's test-series challenge (logged-in students; hidden when none) */}
          <DailyChallengeCard className="mb-6" />
          {/* Ask AI + Continue practice side by side on wide screens; Ask AI
              takes the full row when there is no practice to resume.
              minmax(0,1fr): long text must not push the page wider. */}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mb-6 lg:[&>*:only-child]:col-span-2">
            <div className="min-w-0"><AskAiCard className="h-full" /></div>
            <ContinuePracticeCard className="h-full min-w-0" />
          </div>
          <TrialBanner className="mb-6" />
        </>
      )}
      <ImprovementPlanPopup />
      {/* ✅ Profile completion modal */}
      <ProfileCompletionModal
        open={showProfileModal}
        values={profileValues}
        setValues={setProfileValues}
        onSubmit={handleSaveProfile}
        submitting={savingProfile}
        error={profileError}
        errors={profileErrors}
        onValidate={(vals) => setProfileErrors(validateProfile(vals).errors)}
      />

      {/* HEADER + TABS */}
      <div className="sticky top-0 z-50">
        {/* Mobile Header */}
        <div className="flex gap-3 items-center sm:hidden justify-between px-5 py-4 rounded-3xl bg-white shadow mb-2">
          {!atTabRoot && <BackButton iconOnly onClick={() => navigate(-1)} />}
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Search..."
          />
        </div>

        {/* Desktop Header */}
        <div className="flex flex-col md:flex-row md:items-center rounded-4xl bg-white md:justify-between gap-3 px-5 py-6 shadow">
          <div className="hidden sm:flex items-center space-x-4 md:min-w-[88px]">
            {!atTabRoot && <BackButton onClick={() => navigate(-1)} />}
          </div>
          <div className="flex justify-between space-x-2 md:space-x-4">
            {Object.keys(tabDetails).map((tabKey) => {
              return (
                <button
                  key={tabKey}
                  disabled={false} // Don't actually disable, we want onClick to fire popup
                  className={`px-4 py-2 rounded-full text-md font-semibold transition-colors duration-200 
                    ${activeTab === tabKey
                      ? "bg-primary text-white shadow-sm"
                      : "bg-primary-soft text-primary hover:bg-white hover:shadow-sm"
                    }
                  `}
                  onClick={() => {
                    navigate(tabDetails[tabKey].path);
                  }}
                >
                  <span className="hidden sm:inline">{tabDetails[tabKey].icon}</span>
                  {tabDetails[tabKey].label}
                </button>
              );
            })}
          </div>
          <div className="hidden sm:flex items-center space-x-4">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search..."
            />
          </div>
        </div>
      </div>

      {/* Nested content */}
      <div className={showProfileModal ? "opacity-40 pointer-events-none mt-6" : "mt-6"}>
        <Outlet context={{ searchTerm }} />
      </div>

      {openPremiumPopup && (
        <PremiumPopup onClose={() => setOpenPremiumPopup(false)} />
      )}
    </div>
  );
}
