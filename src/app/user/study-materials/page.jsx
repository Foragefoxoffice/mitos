import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import {
  RotateCw,
  Maximize,
  Minimize,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import { HiViewBoards, HiViewList } from "react-icons/hi";
import { useMediaQuery } from "react-responsive";
import { useSelectedTopics } from "../../../contexts/SelectedTopicsContext";
import { fetchQuestionByTopic } from "../../../utils/api";
import PremiumPopup from "../../../components/PremiumPopup";
import CommonLoader from "../../../components/commonLoader";

import * as pdfjsLib from "pdfjs-dist";
import PdfWorker from "pdfjs-dist/build/pdf.worker.min?worker";

pdfjsLib.GlobalWorkerOptions.workerPort = new PdfWorker();

const API_BASE_URL = "https://mitoslearning.in/api";
const PDF_BASE_URL = "https://mitoslearning.in";

const canvasCache = new Map();
const DPR =
  typeof window !== "undefined"
    ? Math.min(window.devicePixelRatio || 1, 2.5)
    : 1;

/* ---------------------------------------------------
   🔐 ACCESS LOGIC for Practice Button
   Guest → restricted
   Registered → restricted
   Trial (active) → unrestricted
   Premium (active) → unrestricted
--------------------------------------------------- */
const isRestrictedUser = () => {
  if (typeof window === "undefined") return true;

  // 1️⃣ Check if user is a guest (no token)
  const token = localStorage.getItem("token");
  console.log("DEBUG: Token:", token ? "exists" : "missing");
  if (!token) return true;

  const role = (localStorage.getItem("role") || "").toUpperCase();
  console.log("DEBUG: Role:", role);
  if (role === "GUEST") return true;

  // 2️⃣ Get user data from localStorage
  const stored = localStorage.getItem("user");
  console.log("DEBUG: User Data (raw):", stored);
  if (!stored || stored === "undefined" || stored === "null") {
    console.log("DEBUG: No valid user data");
    return true;
  }

  let user;
  try {
    user = JSON.parse(stored);
    console.log("DEBUG: Parsed User:", user);
  } catch (e) {
    console.log("DEBUG: JSON Parse Error:", e);
    return true;
  }

  const status = (user.status || "").toUpperCase();
  const now = new Date();
  console.log("DEBUG: User Status:", status);

  // 3️⃣ Check PREMIUM status with active expiry
  if (status === "PREMIUM") {
    const premiumExpiry = user.premiumExpiry ? new Date(user.premiumExpiry) : null;
    console.log("DEBUG: Premium Expiry:", premiumExpiry, "Now:", now);

    // If no expiry date, treat as unlimited premium access
    if (!premiumExpiry) {
      console.log("DEBUG: ✅ PREMIUM USER (No Expiry) - UNRESTRICTED");
      return false;
    }

    if (premiumExpiry && premiumExpiry > now) {
      console.log("DEBUG: ✅ PREMIUM USER - UNRESTRICTED");
      return false;
    }
    console.log("DEBUG: ❌ PREMIUM EXPIRED - RESTRICTED");
    return true;
  }

  // 4️⃣ Check TRIALED status with active trial
  if (status === "TRIALED") {
    const trialEndsAt = user.trialEndsAt ? new Date(user.trialEndsAt) : null;
    console.log("DEBUG: Trial Ends At:", trialEndsAt, "Now:", now);
    if (trialEndsAt && trialEndsAt > now) {
      console.log("DEBUG: ✅ TRIAL ACTIVE - UNRESTRICTED");
      return false;
    }
    console.log("DEBUG: ❌ TRIAL EXPIRED - RESTRICTED");
    return true;
  }

  // 5️⃣ REGISTERED (no premium/trial) → restricted
  if (status === "REGISTERED") {
    console.log("DEBUG: ❌ REGISTERED USER - RESTRICTED");
    return true;
  }

  // 6️⃣ Default: restrict unknown statuses
  console.log("DEBUG: ❌ UNKNOWN STATUS - RESTRICTED");
  return true;
};

const PdfViewerComponent = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [pdfDocument, setPdfDocument] = useState(null);
  const [pdfUrl, setPdfUrl] = useState(null);
  const [pdfTitle, setPdfTitle] = useState("Document");
  const [pagesPerView, setPagesPerView] = useState(1);
  const [questionCount, setQuestionCount] = useState(null);
  const [showPremiumPopup, setShowPremiumPopup] = useState(false);

  const isMobile = useMediaQuery({ query: "(max-width: 768px)" });
  const { topicId } = useParams(); // ✅ from /chapters/:chapterId/topics/:topicId
  const containerRef = useRef(null);
  const animationFrameRef = useRef(null);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const navigate = useNavigate();
  const { setSelectedTopics } = useSelectedTopics();

  useEffect(() => {
    setPagesPerView(isMobile ? 1 : 2);
  }, [isMobile]);

  const handlePracticeNavigation = () => {
    // Check if user is restricted (guest or registered)
    if (isRestrictedUser()) {
      setShowPremiumPopup(true);
      return;
    }

    // Premium/Trial users can practice
    if (topicId) {
      setSelectedTopics([topicId]);
      navigate("/user/practice", { state: { source: "topics" } });
    }
  };

  // 📄 Fetch PDF
  useEffect(() => {
    if (!topicId) {
      setError("No topicId provided in URL");
      setIsLoading(false);
      return;
    }

    const fetchPdfUrl = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`${API_BASE_URL}/pdf/topic/${topicId}`);
        if (!response.ok)
          throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        if (!data || data.length === 0 || !data[0].url) {
          throw new Error("No PDF found for this topic");
        }

        const fullPdfUrl = `${PDF_BASE_URL}${data[0].url}`;
        setPdfUrl(fullPdfUrl);
        setPdfTitle(data[0].name || "Document");

        const pdf = await pdfjsLib.getDocument({
          url: fullPdfUrl,
          cMapUrl: `//cdn.jsdelivr.net/npm/pdfjs-dist@${pdfjsLib.version}/cmaps/`,
          cMapPacked: true,
        }).promise;

        setPdfDocument(pdf);
        setNumPages(pdf.numPages);
        setIsLoading(false);
      } catch (err) {
        console.error("Error fetching PDF:", err);
        setError(err.message || "Failed to load PDF document");
        setIsLoading(false);
      }
    };

    fetchPdfUrl();
    return () => {
      if (animationFrameRef.current)
        cancelAnimationFrame(animationFrameRef.current);
    };
  }, [topicId]);

  // 🔢 Fetch Question Count
  useEffect(() => {
    if (!topicId) {
      setQuestionCount(0);
      return;
    }
    let cancelled = false;

    (async () => {
      try {
        const res = await fetchQuestionByTopic(topicId);
        let count = 0;
        if (Array.isArray(res)) count = res.length;
        else if (Array.isArray(res?.questions)) count = res.questions.length;
        else if (typeof res?.total === "number") count = res.total;
        else if (typeof res?.count === "number") count = res.count;
        else if (Array.isArray(res?.data)) count = res.data.length;

        if (!cancelled) setQuestionCount(Number.isFinite(count) ? count : 0);
      } catch {
        if (!cancelled) setQuestionCount(0);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [topicId]);


  const getContainerInnerWidth = () => {
    const el = containerRef.current;
    if (!el) return window.innerWidth;
    const cs =
      typeof window !== "undefined" ? window.getComputedStyle(el) : null;
    const padL = cs ? parseFloat(cs.paddingLeft) || 0 : 0;
    const padR = cs ? parseFloat(cs.paddingRight) || 0 : 0;
    return el.clientWidth - padL - padR;
  };

  const computeViewportForPage = (page) => {
    const base = page.getViewport({ scale: 1 });
    const containerW = getContainerInnerWidth();
    const gap = !isMobile && pagesPerView === 2 ? 16 : 0;
    const onePageCssWidth =
      pagesPerView === 2
        ? Math.max(280, (containerW - gap) / 2)
        : containerW;

    const cssScale = Math.max(1, onePageCssWidth / base.width);
    const outputScale = DPR;

    const viewport = page.getViewport({ scale: cssScale });
    return { viewport, cssScale, outputScale };
  };

  const renderPage = useCallback(
    async (pageNum, canvas) => {
      if (!pdfDocument || pageNum < 1 || pageNum > numPages || !canvas) return;
      try {
        const page = await pdfDocument.getPage(pageNum);
        const { viewport, cssScale, outputScale } =
          computeViewportForPage(page);

        const cacheKey = `${pdfUrl}-${pageNum}-s${cssScale.toFixed(
          3
        )}-d${outputScale}`;
        if (canvasCache.has(cacheKey)) {
          const cached = canvasCache.get(cacheKey);
          canvas.width = cached.width;
          canvas.height = cached.height;
          canvas.style.width = `100%`;
          canvas.style.height = `auto`;
          canvas.getContext("2d").drawImage(cached, 0, 0);
          return;
        }

        const ctx = canvas.getContext("2d");
        canvas.style.width = `100%`;
        canvas.style.height = `auto`;
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);

        await page
          .render({
            canvasContext: ctx,
            viewport,
            transform:
              outputScale !== 1
                ? [outputScale, 0, 0, outputScale, 0, 0]
                : null,
          })
          .promise;

        const off = document.createElement("canvas");
        off.width = canvas.width;
        off.height = canvas.height;
        off.getContext("2d").drawImage(canvas, 0, 0);
        canvasCache.set(cacheKey, off);

        if (pageNum < numPages) preloadPage(pageNum + 1);
        if (pageNum > 1) preloadPage(pageNum - 1);
      } catch (err) {
        console.error("Error rendering page:", err);
      }
    },
    [pdfDocument, numPages, pdfUrl, pagesPerView, isMobile]
  );

  const preloadPage = useCallback(
    async (pageNum) => {
      if (!pdfDocument || pageNum < 1 || pageNum > numPages) return;
      try {
        const page = await pdfDocument.getPage(pageNum);
        const { viewport, cssScale, outputScale } =
          computeViewportForPage(page);
        const cacheKey = `${pdfUrl}-${pageNum}-s${cssScale.toFixed(
          3
        )}-d${outputScale}`;
        if (canvasCache.has(cacheKey)) return;

        const temp = document.createElement("canvas");
        temp.width = Math.floor(viewport.width * outputScale);
        temp.height = Math.floor(viewport.height * outputScale);

        await page
          .render({
            canvasContext: temp.getContext("2d"),
            viewport,
            transform:
              outputScale !== 1
                ? [outputScale, 0, 0, outputScale, 0, 0]
                : null,
          })
          .promise;

        canvasCache.set(cacheKey, temp);
      } catch (err) {
        console.error("Error preloading page:", err);
      }
    },
    [pdfDocument, numPages, pdfUrl, pagesPerView, isMobile]
  );

  const goToPage = useCallback(
    (newPage) => {
      if (newPage < 1 || newPage > numPages) return;
      animationFrameRef.current = requestAnimationFrame(() => {
        setCurrentPage(newPage);
      });
    },
    [numPages]
  );

  const goToNextPage = useCallback(() => {
    const increment = pagesPerView === 1 ? 1 : 2;
    goToPage(Math.min(currentPage + increment, numPages));
  }, [currentPage, numPages, pagesPerView, goToPage]);

  const goToPrevPage = useCallback(() => {
    const decrement = pagesPerView === 1 ? 1 : 2;
    goToPage(Math.max(currentPage - decrement, 1));
  }, [currentPage, pagesPerView, goToPage]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = 0;
  };
  const handleTouchMove = (e) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const deltaX = touchStartX.current - touchEndX.current;
    const absDeltaX = Math.abs(deltaX);
    if (absDeltaX < 50) return;
    if (deltaX > 0 && currentPage < numPages) goToNextPage();
    else if (deltaX < 0 && currentPage > 1) goToPrevPage();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      switch (e.key) {
        case "ArrowLeft":
          goToPrevPage();
          break;
        case "ArrowRight":
          goToNextPage();
          break;
        case "Home":
          goToPage(1);
          break;
        case "End":
          goToPage(numPages);
          break;
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNextPage, goToPrevPage, goToPage, numPages]);

  useEffect(() => {
    if (!pdfDocument) return;
    const canvas1 = containerRef.current?.querySelector("#page1");
    const canvas2 = containerRef.current?.querySelector("#page2");
    if (canvas1) renderPage(currentPage, canvas1);
    if (pagesPerView === 2 && currentPage < numPages && canvas2)
      renderPage(currentPage + 1, canvas2);
  }, [currentPage, pdfDocument, pagesPerView, numPages, renderPage]);

  useEffect(() => {
    const onResize = () => {
      canvasCache.clear();
      setCurrentPage((p) => p);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  useEffect(() => {
    canvasCache.clear();
    setCurrentPage((p) => p);
  }, [pagesPerView, isFullscreen, isMobile]);

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      document.documentElement.requestFullscreen().catch(console.error);
    } else {
      document.exitFullscreen();
    }
    setIsFullscreen(!isFullscreen);
  };

  const togglePagesPerView = () => {
    setPagesPerView((prev) => (prev === 1 ? 2 : 1));
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  if (isLoading) {
    return (
      <CommonLoader />
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center p-8 bg-white rounded-lg shadow-md max-w-md mx-4">
          <h2 className="text-xl font-bold text-red-600 mb-4">
            Error Loading Materials
          </h2>
          <p className="text-gray-600 mb-6">
            We encountered an error while loading the materials.
          </p>
          <a href="/user/dashboard" className="btn m-auto">
            Back to Dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full ${isFullscreen
        ? "fixed inset-0 bg-black z-100 overflow-y-scroll"
        : "min-h-screen bg-gray-100"
        }`}
    >
      {/* Header */}
      <div className="bg-white shadow-md sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-4 w-full md:w-auto">
            {/* Back Button */}
            <button
              onClick={() => navigate(-1)}
              className="p-2 rounded-full bg-gray-100 hover:bg-gray-200"
            >
              <ChevronLeft className="w-5 h-5 text-gray-700" />
            </button>

            <h1 className="text-lg text-accent font-semibold truncate max-w-xs md:max-w-md">
              {pdfTitle}
            </h1>
            <span className="text-sm text-gray-500">
              Page {currentPage}-
              {Math.min(currentPage + pagesPerView - 1, numPages)} of {numPages}
            </span>
          </div>

          {/* Controls */}
          <div className="flex flex-row md:flex-row items-center gap-2 w-full md:w-auto">
            {questionCount > 1 && (
              <button
                onClick={handlePracticeNavigation}
                className="bg-primary text-white py-2 px-4 md:px-6 rounded-full shadow-lg w-full md:w-auto"
              >
                Practice This Topic
              </button>
            )}

            <div className=" items-center space-x-2 hidden sm:flex">
              <button
                onClick={() => goToPage(1)}
                disabled={currentPage === 1}
                className="h-8 px-3 text-sm font-semibold rounded-full border border-line bg-surface text-primary hover:bg-primary-soft disabled:opacity-40 disabled:hover:bg-surface"
              >
                First
              </button>
              <button
                onClick={goToPrevPage}
                disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:opacity-40"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                onClick={goToNextPage}
                disabled={currentPage >= numPages}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:opacity-40"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <button
                onClick={() => goToPage(numPages)}
                disabled={currentPage === numPages}
                className="h-8 px-3 text-sm font-semibold rounded-full border border-line bg-surface text-primary hover:bg-primary-soft disabled:opacity-40 disabled:hover:bg-surface"
              >
                Last
              </button>
            </div>

            {!isMobile && (
              <div
                onClick={togglePagesPerView}
                className="relative inline-flex items-center cursor-pointer bg-primary p-1 rounded-full w-32 shadow-md"
              >
                <span
                  className={`absolute top-1 left-1 h-5 w-14 rounded-full bg-white shadow transform transition-transform ${pagesPerView === 2 ? "translate-x-16" : ""
                    }`}
                ></span>
                <div className="z-10 w-1/2 flex items-center justify-center">
                  <HiViewList
                    className={`${pagesPerView === 1 ? "text-primary" : "text-white"
                      }`}
                  />
                  <span
                    className={`text-sm font-medium ${pagesPerView === 1 ? "text-primary" : "text-white"
                      }`}
                  >
                    1
                  </span>
                </div>
                <div className="z-10 w-1/2 flex items-center justify-center">
                  <HiViewBoards
                    className={`${pagesPerView === 2 ? "text-primary" : "text-white"
                      }`}
                  />
                  <span
                    className={`text-sm font-medium ${pagesPerView === 2 ? "text-primary" : "text-white"
                      }`}
                  >
                    2
                  </span>
                </div>
              </div>
            )}

            <button onClick={toggleFullscreen} className="p-2 rounded-full text-black">
              {isFullscreen ? (
                <Minimize className="w-5 h-5" />
              ) : (
                <Maximize className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* PDF container */}
      <div
        ref={containerRef}
        className={`pdf-container w-full ${isFullscreen ? "mt-14" : ""
          } flex items-center justify-center p-4 ${isMobile ? "overflow-hidden" : "overflow-auto"
          }`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          className={`relative ${isMobile ? "w-full h-full" : "flex gap-4"
            } bg-gray-200`}
        >
          <div className={`relative ${isMobile ? "w-full h-full" : "flex-1"}`}>
            <canvas id="page1" className="w-full h-auto block" />
          </div>
          {pagesPerView === 2 && currentPage < numPages && (
            <div className="flex-1 relative">
              <canvas id="page2" className="w-full h-auto block" />
            </div>
          )}
          {isMobile && (
            <>
              {currentPage > 1 && (
                <button
                  onClick={goToPrevPage}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}
              {currentPage < numPages && (
                <button
                  onClick={goToNextPage}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black/50 text-white p-2 rounded-full"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Premium Popup for restricted users */}
      {showPremiumPopup && <PremiumPopup onClose={() => setShowPremiumPopup(false)} />}
    </div>
  );
};

export default function StudyMaterialsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-screen">
          <RotateCw className="w-12 h-12 text-primary animate-spin" />
          <p className="mt-4 text-lg">Loading document...</p>
        </div>
      }
    >
      <PdfViewerComponent />
    </Suspense>
  );
}
