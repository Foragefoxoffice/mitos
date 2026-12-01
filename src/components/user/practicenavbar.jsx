import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // ✅ replace next/navigation
import { BackButton } from "../ui";
import UserDropdown from "../UserDropdown";
import { getMe } from "../../utils/api";

const PracticeNavbar = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        console.error("No token found");
        return;
      }

      try {
        const response = await getMe(token);

        if (!response.ok) {
          throw new Error("Failed to fetch user data");
        }

        const data = await response.json();
        setUser(data);
      } catch (error) {
        console.error("Error fetching user:", error);
      }
    };

    fetchUser();
  }, []);

  return (
    <div className="">
      <div className="test_header flex justify-between">
        {/* Left section */}
        <div className="flex justify-center items-center gap-6">
          <BackButton onClick={() => navigate(-1)} />
          <h1 className="text-xl md:text-2xl font-bold text-ink">Practice</h1>
        </div>

        {/* Logo */}
        <a href="/user/dashboard">
          <img
            src={"/images/logo/logo.png"} // ✅ normal <img> in Vite
            className="hidden md:block"
            alt="logo"
            referrerPolicy="no-referrer"
            width={150}
            height={80}
          />
        </a>

        {/* User Dropdown */}
        <UserDropdown user={user} />
      </div>
    </div>
  );
};

export default PracticeNavbar;
