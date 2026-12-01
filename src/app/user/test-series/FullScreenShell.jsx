import { TestHeader } from "../../../components/fulltest/TestHeader";

// Full-screen page frame (no sidebar) — same header and spacing as the
// normal test page. Used by test-series result + reattempt.
export default function FullScreenShell({ children }) {
  return (
    <div className="min-h-screen bg-page px-4 sm:px-10 md:px-10 lg:px-20 pt-6 pb-16">
      <TestHeader />
      <div className="max-w-[1400px] mx-auto mt-4">{children}</div>
    </div>
  );
}
