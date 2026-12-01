"use client";
import { useEffect, useState } from "react";
import { deepLinkPath } from "../../utils/deepLinks";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useNavigate } from "react-router-dom";
import { useSubscription } from "@/contexts/SubscriptionContext";

// Banners for one app section (HOME on the dashboard). The server returns
// them highest priority first; we keep that order.
const BannerComponent = ({ section = "HOME" }) => {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [loadingBanners, setLoadingBanners] = useState(true);
  const { subscriptionStatus, isTrialActive, isTrialExpired } = useSubscription();

  // Detect platform: mobile web or desktop
  const isMobileWeb = typeof window !== "undefined" && window.innerWidth < 768;
  const platform = isMobileWeb ? "WEB_MOBILE" : "WEB_DESKTOP";

  // Slider settings
  const sliderSettings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 3000,
    arrows: false,
    swipeToSlide: true,
    adaptiveHeight: true
  };

  // Fetch banners
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        const response = await fetch(
          `https://mitoslearning.in/api/banners?section=${encodeURIComponent(section)}`
        );

        if (!response.ok) {
          throw new Error("Failed to fetch banners");
        }

        const data = await response.json();
        const activeBanners = data.filter(banner => {
          if (!banner.isActive) return false;
          if (banner.platform !== platform) return false;

          let targets;
          try {
            targets = Array.isArray(banner.targetUsers)
              ? banner.targetUsers
              : JSON.parse(banner.targetUsers || '["ALL"]');
          } catch {
            targets = ['ALL'];
          }

          if (targets.includes('ALL')) return true;
          if (targets.includes('ACTIVE_TRIAL') && isTrialActive) return true;
          if (targets.includes('TRIAL_EXPIRED') && isTrialExpired) return true;

          const statusMap = {
            'PREMIUM': 'PREMIUM',
            'TRIAL': 'TRIALED',
            'TRIALED': 'TRIALED',
            'REGISTERED': 'REGISTERED',
            'SUSPENDED': 'SUSPENDED',
          };
          const myStatus = statusMap[subscriptionStatus] || 'REGISTERED';
          return targets.includes(myStatus);
        });
        // Admin priority order (lower first), like the app
        setBanners([...activeBanners].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)));
      } catch (error) {
        console.error("Error fetching banners:", error);
      } finally {
        setLoadingBanners(false);
      }
    };

    if (subscriptionStatus && subscriptionStatus !== 'loading') {
      fetchBanners();
    }
  }, [subscriptionStatus, isTrialActive, isTrialExpired, platform, section]);

  // http(s) links open in a new tab, "/path" links navigate inside the web
  // app; app screen names (e.g. "Subscription") aren't web routes → not clickable.
  const renderBanner = (banner) => {
    const img = (
      <img
        referrerPolicy="no-referrer"
        className="w-full h-auto max-h-80 object-cover bg-transparent rounded-[50px]"
        src={`https://mitoslearning.in${banner.imageUrl}`}
        alt={banner.title}
      />
    );
    const url = (banner.redirectUrl || "").trim();
    if (/^https?:\/\//i.test(url)) {
      return (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {img}
        </a>
      );
    }
    if (url.startsWith("/")) {
      return (
        <button type="button" className="block w-full p-0 bg-transparent border-0 cursor-pointer" onClick={() => navigate(url)}>
          {img}
        </button>
      );
    }
    // App screen names ("Subscription", "ErrorBook"…) → the matching web page
    const webPath = deepLinkPath(url);
    if (webPath) {
      return (
        <button type="button" className="block w-full p-0 bg-transparent border-0 cursor-pointer" onClick={() => navigate(webPath)}>
          {img}
        </button>
      );
    }
    return img;
  };

  // Nothing at all while loading, on error, or when there are no banners.
  if (loadingBanners || banners.length === 0) return null;

  return (
    <div className="banner-slider-container">
      <Slider {...sliderSettings} infinite={banners.length > 1}>
        {banners.map((banner) => (
          <div key={banner.id}>{renderBanner(banner)}</div>
        ))}
      </Slider>
    </div>
  );
};

export default BannerComponent;