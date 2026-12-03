"use client";
import React, { useState, useEffect, useContext } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { fetchPortions, fetchSubjectsByPortions } from "../../utils/api";
import { TestContext } from "../../contexts/TestContext";
import PremiumPopup from "../PremiumPopup";
import CommonLoader from "../commonLoader";
import KeyInfo from "../KeyInfo";

export default function Portion() {
  const [portions, setPortions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showPremiumPopup, setShowPremiumPopup] = useState(false);
  const [fullPortionLoading, setFullPortionLoading] = useState(false);

  const { setTestData } = useContext(TestContext);
  const { searchTerm } = useOutletContext();   // ✅ searchTerm from Dashboard
  const navigate = useNavigate();

  /* ---------------------------------------------------
     🔐 ACCESS LOGIC for Test Options
     Guest → restricted
     Registered → restricted
     Trial (active) → unrestricted
     Premium (active) → unrestricted
  --------------------------------------------------- */
  const isRestrictedUser = () => {
    if (typeof window === "undefined") return true;

    // 1️⃣ Check if user is a guest (no token)
    const token = localStorage.getItem("token");
    if (!token) return true;

    const role = (localStorage.getItem("role") || "").toUpperCase();
    if (role === "GUEST") return true;

    // 2️⃣ Get user data from localStorage
    const stored = localStorage.getItem("user");
    if (!stored) return true;

    let user;
    try {
      user = JSON.parse(stored);
    } catch {
      return true;
    }

    const status = (user.status || "").toUpperCase();
    const now = new Date();

    // 3️⃣ Check PREMIUM status with active expiry
    if (status === "PREMIUM") {
      const premiumExpiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;

      // If no expiry date, treat as unlimited premium access
      if (!premiumExpiry) {
        return false; // Unrestricted
      }

      if (premiumExpiry && premiumExpiry > now) return false;
      return true;
    }

    // 4️⃣ Check TRIALED status with active trial
    if (status === "TRIALED") {
      const trialEndsAt = user.trialEndsAt ? new Date(user.trialEndsAt) : null;
      if (trialEndsAt && trialEndsAt > now) return false;
      return true;
    }

    // 5️⃣ REGISTERED (no premium/trial) → restricted
    if (status === "REGISTERED") return true;

    // 6️⃣ Default: restrict unknown statuses
    return true;
  };

  useEffect(() => {
    const loadPortions = async () => {
      try {
        const portionsData = await fetchPortions();
        if (!Array.isArray(portionsData)) {
          throw new Error("Invalid data format received");
        }

        const portionsWithDetails = await Promise.all(
          portionsData.map(async (portion) => {
            try {
              const details = await fetchSubjectsByPortions(portion.id);
              return {
                ...portion,
                detailCount: Array.isArray(details) ? details.length : 0,
              };
            } catch {
              return { ...portion, detailCount: 0 };
            }
          })
        );

        setPortions(portionsWithDetails);
      } catch (err) {
        console.error("Failed to fetch portions:", err);
        setError("Unable to load portions. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    loadPortions();
  }, []);

  // 🔎 search filter (case-insensitive)
  const filteredPortions = portions.filter((portion) =>
    portion.name.toLowerCase().includes(searchTerm?.toLowerCase() || "")
  );

  const handlePortionClick = (portion) => {
    if (isRestrictedUser()) return setShowPremiumPopup(true);

    setTestData({ testname: "portion-full-test", portionId: portion.id });
    navigate("/user/test"); // ✅ new start page
  };

  const handleFullPortionTestClick = () => {
    if (isRestrictedUser()) return setShowPremiumPopup(true);

    setFullPortionLoading(true);
    setTestData({ testname: "full-portion" });
    navigate("/user/test"); // ✅ new start page
  };

  const handleCustomPortionClick = (portion) => {
    if (isRestrictedUser()) return setShowPremiumPopup(true);

    navigate(`/user/dashboard/test/${portion.id}/subjects`); // ✅ nested route
  };

  return (
    <div className="py-6">
      <KeyInfo className="mb-4 px-4">
        Evaluate your NEET readiness with structured tests — tap any term or ask <b className="font-semibold">Mitos AI</b> for help along the way
      </KeyInfo>
      {loading && <CommonLoader />}
      {error && <p className="text-red-500 text-center">{error}</p>}

      {!loading && !error && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 px-4">
          {/* Full Portion Card */}
          <div className="bg-bio12 text-white rounded-xl p-6 relative shadow-md flex flex-col justify-between">
            <div className="portion-card-inner">
              <div>
                <h2 className="md:text-2xl text-2xl font-semibold mb-1">
                  Full Portion
                </h2>
                <p className="text-md text-white mb-6">11th & 12th</p>
              </div>
              <div>
                <img
                  src="/images/practice/test-img1.png"
                  alt="Full Icon"
                  className="md:w-20 w-20"
                />
              </div>
            </div>

            <button
              onClick={handleFullPortionTestClick}
              className={`w-full py-3 rounded-full bg-white text-green-700 font-semibold text-md transition-all hover:translate-y-[-1px] ${isRestrictedUser() ? "opacity-50 cursor-not-allowed" : ""
                }`}
              disabled={fullPortionLoading}
            >
              {fullPortionLoading ? (
                <svg
                  className="animate-spin h-5 w-5 mx-auto text-green-700"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                  />
                </svg>
              ) : (
                "Full Portion Test"
              )}
            </button>
          </div>

          {/* Portion Cards */}
          {filteredPortions.map((portion) => {
            const bgColor =
              portion.name === "11th"
                ? "bg-phy11"
                : "bg-chem12";

            const btnText =
              portion.name === "11th"
                ? "text-phy11"
                : "text-chem12";

            return (
              <div
                key={portion.id}
                className={`text-white rounded-xl p-6 relative shadow-md ${bgColor}`}
              >
                <div className="portion-card-inner flex justify-between">
                  <div>
                    <h2 className="md:text-2xl text-xl font-semibold mb-1">
                      {portion.name} Portion
                    </h2>
                    <p className="text-md text-white mb-6">
                      {portion.detailCount} Subjects
                    </p>
                  </div>
                  <div>
                    <img
                      src="/images/practice/test-img1.png"
                      alt={`${portion.name} Icon`}
                      className="md:w-16 w-16"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <button
                    onClick={() => handleCustomPortionClick(portion)}
                    className={`w-full py-3 rounded-full bg-white ${btnText} font-semibold text-md transition-all hover:translate-y-[-1px] ${isRestrictedUser() ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                  >
                    Custom Chapter Test
                  </button>
                  <button
                    onClick={() => handlePortionClick(portion)}
                    className={`w-full py-3 rounded-full bg-white ${btnText} font-semibold text-md transition-all hover:translate-y-[-1px] ${isRestrictedUser() ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                  >
                    Full Test
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showPremiumPopup && (
        <PremiumPopup onClose={() => setShowPremiumPopup(false)} />
      )}
    </div>
  );
}
