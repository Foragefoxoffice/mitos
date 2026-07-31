"use client";
import { useEffect, useState } from "react";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { useSubscription } from "@/contexts/SubscriptionContext";

const BannerComponent = () => {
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
        const response = await fetch("https://mitoslearning.in/api/banners");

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
        setBanners(activeBanners);
      } catch (error) {
        console.error("Error fetching banners:", error);
      } finally {
        setLoadingBanners(false);
      }
    };

    if (subscriptionStatus && subscriptionStatus !== 'loading') {
      fetchBanners();
    }
  }, [subscriptionStatus, isTrialActive, isTrialExpired, platform]);

  return (
    <div className="banner-slider-container">
      {loadingBanners ? (
        <div className="text-center py-10">Loading banners...</div>
      ) : banners.length > 0 ? (
        <Slider {...sliderSettings}>
          {banners.map((banner) => (
            <div key={banner.id}>
              <a
                href={banner.redirectUrl}
                target="_blank"
                rel="noopener noreferrer bg-transparent"
              >
                <img
                  referrerPolicy="no-referrer"
                  className="w-full h-auto max-h-80 object-cover bg-transparent rounded-[50px]"
                  src={`https://mitoslearning.in${banner.imageUrl} `}
                  alt={banner.title}
                />
              </a>
            </div>
          ))}
        </Slider>
      ) : (
        <div className="text-center py-10">No banners available</div>
      )}
    </div>
  );
};

export default BannerComponent;