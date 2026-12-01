import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CommonLoader from "../../../components/commonLoader";
import { useSubscription } from "../../../contexts/SubscriptionContext";
import { getMe, updateMyProfile, deleteMyAccount, logout } from "../../../utils/api";
import { Button, Select } from "../../../components/ui";

const PHONE_REGEX = /^(?:\+?91[-\s]?)?[6-9]\d{9}$/; // Indian 10-digit, optional +91
const IMAGE_BASE = "https://mitoslearning.in";

const toImageUrl = (p) => (p ? (p.startsWith("http") ? p : `${IMAGE_BASE}${p}`) : "");
const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

// Backend errors come back as { message } or { errors: { field: msg } }.
const apiErrorMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (data?.errors) return Object.values(data.errors).join(" ");
  return err?.message || fallback;
};

export default function UserSettings() {
  const navigate = useNavigate();
  const { isPremium, isTrialActive, isTrialExpired, premiumExpiry, trialEndsAt, subscriptionStatus } =
    useSubscription();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [profileImage, setProfileImage] = useState(null);
  const [profilePreview, setProfilePreview] = useState("");

  const [formData, setFormData] = useState({ name: "", phoneNumber: "", age: "", gender: "", className: "" });
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null); // { type: "ok"|"error", text }

  // Delete account (in-page confirm, no window.confirm)
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const loadUser = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await getMe();
      setUser(data);
      setFormData({
        name: data?.name || "",
        phoneNumber: "",
        age: data?.age ? String(data.age) : "",
        gender: (data?.gender || "").toLowerCase().replace(/_/g, "-"),
        className: data?.className ? String(data.className).toUpperCase().replace("CLASS_", "") : "",
      });
      setProfilePreview(toImageUrl(data?.profile));
    } catch (e) {
      setError(apiErrorMessage(e, "Failed to load your profile."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadUser(); }, []);

  // Phone/email are locked once set (same as the app); a phone can only be
  // added when the account has none.
  const hasPhone = !!user?.phoneNumber;

  const errors = useMemo(() => {
    const e = {};
    if (!formData.name.trim()) e.name = "Please enter your full name.";
    if (!hasPhone && formData.phoneNumber.trim() && !PHONE_REGEX.test(formData.phoneNumber.trim())) {
      e.phoneNumber = "Enter a valid Indian mobile number (10 digits, +91 optional).";
    }
    if (formData.age) {
      const age = Number(formData.age);
      if (Number.isNaN(age) || !Number.isInteger(age)) e.age = "Age must be a whole number.";
      else if (age < 13 || age > 120) e.age = "Age must be between 13 and 120.";
    }
    return e;
  }, [formData, hasPhone]);

  const isValid = Object.keys(errors).length === 0;
  const markTouched = (name) => setTouched((t) => ({ ...t, [name]: true }));

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "age") {
      if (value === "" || /^\d{0,3}$/.test(value)) setFormData((prev) => ({ ...prev, age: value }));
      return;
    }
    if (name === "phoneNumber") {
      setFormData((prev) => ({ ...prev, phoneNumber: value.replace(/\s+/g, "") }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSaveMessage({ type: "error", text: "Please select a valid image file (jpeg, png, webp, etc.)." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setSaveMessage({ type: "error", text: "Image size must be under 5 MB." });
      return;
    }
    setProfileImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setProfilePreview(reader.result?.toString() || "");
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, phoneNumber: true, age: true });
    setSaveMessage(null);
    if (!isValid) return;

    const genderMap = {
      male: "MALE",
      female: "FEMALE",
      other: "OTHER",
      "prefer-not-to-say": "PREFER_NOT_TO_SAY",
    };

    const fd = new FormData();
    fd.append("name", formData.name.trim());
    if (formData.age) fd.append("age", String(Number(formData.age)));
    if (formData.gender) fd.append("gender", genderMap[formData.gender] || formData.gender);
    if (formData.className) fd.append("className", formData.className);
    // Only send a phone when the account has none yet.
    if (!hasPhone && formData.phoneNumber.trim()) {
      fd.append("phoneNumber", formData.phoneNumber.replace(/\D/g, "").slice(-10));
    }
    if (profileImage) fd.append("profile", profileImage);

    try {
      setIsSubmitting(true);
      const json = await updateMyProfile(user?.id, fd);
      const updated = json?.updatedUser || json?.user || json?.data || json;
      setUser((prev) => ({ ...prev, ...updated }));
      if (updated?.profile) setProfilePreview(toImageUrl(updated.profile));
      setProfileImage(null);
      setFormData((prev) => ({ ...prev, phoneNumber: "" }));
      setSaveMessage({ type: "ok", text: "Profile updated." });
    } catch (err) {
      setSaveMessage({ type: "error", text: apiErrorMessage(err, "Failed to update profile.") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteMyAccount();
      logout({ reason: "Your account has been deleted." });
    } catch (err) {
      setDeleteError(apiErrorMessage(err, "Failed to delete account. Please try again."));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto p-6 text-center">
        <CommonLoader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto p-6 rounded-xl bg-red-50 border border-red-200">
        <p className="text-red-700 font-semibold mb-2">Error loading profile</p>
        <p className="text-red-600 mb-4">{error}</p>
        <button onClick={loadUser} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700">
          Try Again
        </button>
      </div>
    );
  }

  const fieldHint = (text) => <p className="mt-1 text-xs text-gray-500">{text}</p>;
  const fieldError = (name) =>
    touched[name] && errors[name] ? <p className="mt-1 text-sm text-red-600">{errors[name]}</p> : null;

  // Subscription badge (same states as the app's settings screen)
  let badge = { text: "Free", cls: "bg-gray-100 text-gray-700" };
  if (subscriptionStatus === "PREMIUM" && isPremium) badge = { text: "Premium", cls: "bg-primary-soft text-primary" };
  else if (isTrialActive) badge = { text: "Free Trial", cls: "bg-green-100 text-green-700" };
  else if (isTrialExpired) badge = { text: "Trial Expired", cls: "bg-red-100 text-red-700" };

  let validity = null;
  if (subscriptionStatus === "PREMIUM" && premiumExpiry) validity = `Valid until ${formatDate(premiumExpiry)}`;
  else if (isTrialActive && trialEndsAt) validity = `Trial valid until ${formatDate(trialEndsAt)}`;

  return (
    <div className="mx-auto p-5 md:p-8">
      {/* Header */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm mb-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              {profilePreview ? (
                <div className="relative w-20 h-20 rounded-full overflow-hidden ring-2 ring-gray-200">
                  <img
                    src={profilePreview}
                    alt="Profile"
                    referrerPolicy="no-referrer"
                    className="object-cover w-full h-full"
                    onError={(e) => { e.currentTarget.src = "/images/user/default.png"; }}
                  />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-full bg-gray-200 ring-2 ring-gray-300 flex items-center justify-center">
                  <span className="text-xl">👤</span>
                </div>
              )}

              <label className="absolute -bottom-1 -right-1 bg-primary hover:bg-primary-hover text-white rounded-full p-2 cursor-pointer shadow-md">
                <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z"
                    clipRule="evenodd"
                  />
                </svg>
              </label>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-800">{user?.name || "User"}</h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${badge.cls}`}>{badge.text}</span>
                {validity && <span className="text-sm text-gray-600">{validity}</span>}
              </div>
              {!isPremium && (
                <button
                  type="button"
                  onClick={() => navigate("/plans")}
                  className="mt-2 text-sm font-semibold text-primary hover:underline"
                >
                  Upgrade
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-hover"
          >
            Log Out
          </button>
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-gray-200 bg-white p-5 md:p-6 shadow-sm space-y-6"
        noValidate
      >
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="settings-name" className="block text-gray-700 font-medium mb-1">
              Full Name <span className="text-red-600">*</span>
            </label>
            <input
              id="settings-name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={() => markTouched("name")}
              placeholder="Your full name"
              className={`w-full p-3 rounded-lg border ${touched.name && errors.name ? "border-red-500" : "border-gray-300"} focus:outline-none focus:ring-2 focus:ring-primary`}
            />
            {fieldHint("This name will be shown on your profile.")}
            {fieldError("name")}
          </div>

          <div>
            <label htmlFor="settings-phone" className="block text-gray-700 font-medium mb-1">Phone Number</label>
            {hasPhone ? (
              <>
                <p id="settings-phone" className="w-full p-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-700">
                  {user.phoneNumber}
                </p>
                {fieldHint("Your phone number can't be changed.")}
              </>
            ) : (
              <>
                <input
                  id="settings-phone"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  onBlur={() => markTouched("phoneNumber")}
                  inputMode="tel"
                  placeholder="+91XXXXXXXXXX or 9XXXXXXXXX"
                  className={`w-full p-3 rounded-lg border ${touched.phoneNumber && errors.phoneNumber ? "border-red-500" : "border-gray-300"} focus:outline-none focus:ring-2 focus:ring-primary`}
                />
                {fieldHint("Add your 10-digit Indian mobile. It can't be changed later.")}
                {fieldError("phoneNumber")}
              </>
            )}
          </div>
        </div>

        {user?.email && (
          <div>
            <label className="block text-gray-700 font-medium mb-1">Email</label>
            <p className="w-full p-3 rounded-lg border border-gray-200 bg-gray-50 text-gray-700">{user.email}</p>
            {fieldHint("Your email can't be changed.")}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="settings-age" className="block text-gray-700 font-medium mb-1">Age</label>
            <input
              id="settings-age"
              name="age"
              value={formData.age}
              onChange={handleChange}
              onBlur={() => markTouched("age")}
              placeholder="e.g., 18"
              className={`w-full p-3 rounded-lg border ${touched.age && errors.age ? "border-red-500" : "border-gray-300"} focus:outline-none focus:ring-2 focus:ring-primary`}
            />
            {fieldHint("Optional. If provided, must be between 13 and 120.")}
            {fieldError("age")}
          </div>

          <div>
            <label htmlFor="settings-class" className="block text-gray-700 font-medium mb-1">Class</label>
            <Select
              id="settings-class"
              value={formData.className}
              onChange={(value) => handleChange({ target: { name: "className", value } })}
              placeholder="Select your class"
              options={[
                { value: "11", label: "Class 11" },
                { value: "12", label: "Class 12" },
                { value: "REPEATER", label: "Repeater" },
              ]}
            />
            {fieldHint("Used to tailor your practice and predictions.")}
          </div>

          <div>
            <label htmlFor="settings-gender" className="block text-gray-700 font-medium mb-1">Gender</label>
            <Select
              id="settings-gender"
              value={formData.gender}
              onChange={(value) => handleChange({ target: { name: "gender", value } })}
              placeholder="Select"
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
                { value: "other", label: "Other" },
                { value: "prefer-not-to-say", label: "Prefer not to say" },
              ]}
            />
            {fieldHint("Optional.")}
          </div>
        </div>

        {saveMessage && (
          <p
            className={`text-sm px-3 py-2 rounded-lg ${saveMessage.type === "ok" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
            role="status"
          >
            {saveMessage.text}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting || !isValid}
          className={`w-full mt-2 rounded-xl py-3 font-semibold text-white transition ${isSubmitting || !isValid ? "bg-primary/50 cursor-not-allowed" : "bg-primary hover:bg-primary-hover"}`}
        >
          {isSubmitting ? "Saving..." : "Save Changes"}
        </button>
      </form>

      {/* Mobile logout */}
      <div className="md:hidden mt-4">
        <button
          type="button"
          onClick={() => logout()}
          className="w-full rounded-xl py-3 font-semibold bg-gray-100 text-gray-800 hover:bg-gray-200"
        >
          Log Out
        </button>
      </div>

      {/* Help centre (same address + prefilled mail as the app) */}
      <div className="mt-8 rounded-xl border border-line bg-surface p-5 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <h3 className="text-lg font-bold text-ink">Need help?</h3>
          <p className="text-sm text-ink-muted">Write to us at support@mitoslearning.in — we usually reply within a day.</p>
        </div>
        <a
          href={`mailto:support@mitoslearning.in?subject=${encodeURIComponent("Help Request")}&body=${encodeURIComponent(
            `Hi Mitos Learning Team,\n\nI need help with:\n\n\n---\nAccount: ${user?.email || user?.phoneNumber || ""}`
          )}`}
          className="rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-5 py-2.5"
        >
          Contact support
        </a>
      </div>

      {/* Danger zone */}
      <div className="mt-6 rounded-2xl border border-red-200 bg-white p-5 md:p-6 shadow-sm">
        <h3 className="text-lg font-bold text-red-700">Danger Zone</h3>
        <p className="text-sm text-gray-600 mt-1">
          Permanently deletes your account. This phone number and email can&apos;t be used again.
        </p>

        {!confirmDelete ? (
          <Button variant="secondary" className="mt-4 !text-red-700 !border-red-300 hover:!bg-red-50"
            onClick={() => { setConfirmDelete(true); setDeleteError(""); }}>
            Delete account
          </Button>
        ) : (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-4">
            <p className="text-sm text-red-800 font-medium">
              This will permanently delete your account and personal data. This phone number and email can&apos;t
              be used to create a new account. This cannot be undone.
            </p>
            {isPremium && (
              <p className="text-sm text-red-800 mt-2">
                Your premium/trial access will be lost and is not refundable.
              </p>
            )}
            {deleteError && <p className="text-sm text-red-700 mt-2 font-semibold">{deleteError}</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              <Button variant="danger" onClick={handleDeleteAccount} loading={deleting}>
                {deleting ? "Deleting…" : "Yes, delete my account"}
              </Button>
              <Button variant="secondary" onClick={() => setConfirmDelete(false)} disabled={deleting}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
