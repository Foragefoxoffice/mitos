import React from "react";

// fullScreen: centre in the whole viewport (pages without the sidebar layout,
// e.g. the test page) instead of a 400px block at the top.
export default function CommonLoader({ fullScreen = false }) {
  return (
    <div className={fullScreen
      ? "fixed inset-0 z-40 flex items-center justify-center bg-page"
      : "flex items-center h-[400px] mb-6 justify-center"}>
      <div className="relative flex items-center justify-center">
        {/* Spinning ring */}
        <div className="w-20 h-20 rounded-full border-4 border-gray-200 border-t-primary animate-spin"></div>

        {/* Logo in center */}
        <img
          src="/images/logo/logo1.png"
          alt="Mitos Logo"
          className="absolute w-12 h-12 object-contain"
        />
      </div>
    </div>
  );
}
