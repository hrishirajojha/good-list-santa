import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, Outlet } from "react-router-dom";
import "@/App.css";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Header, Footer } from "@/components/Chrome";
import { Snow } from "@/components/Snow";
import { Spinner } from "@/components/Decor";
import Landing from "@/pages/Landing";
import Home from "@/pages/Home";
import SignIn from "@/pages/SignIn";
import Groups from "@/pages/Groups";
import GroupDetail from "@/pages/GroupDetail";
import DrawPage from "@/pages/DrawPage";
import JoinPage from "@/pages/JoinPage";
import Wishlist from "@/pages/Wishlist";
import TakeQuiz from "@/pages/TakeQuiz";
import QuizBuilder from "@/pages/QuizBuilder";
import SantasList from "@/pages/SantasList";
import Judge from "@/pages/Judge";
import MatchWishlist from "@/pages/MatchWishlist";

function Shell() {
  return (
    <>
      <Snow />
      <PauseWhenHidden />
      <Header />
      <main id="main">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="photo-bg photo-velvet page"><Spinner label="Checking Santa's list…" /></div>;
  if (!user) return <Navigate to={`/signin?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

/* Pause every CSS animation loop (snow, sparkles, twinkles) while the tab is hidden.
 * requestAnimationFrame loops (house spark, gift bow) already pause in hidden tabs. */
function PauseWhenHidden() {
  React.useEffect(() => {
    const sync = () => document.documentElement.classList.toggle("tab-hidden", document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    // Phones: when the keyboard opens, keep the focused field and its form's submit button in view.
    const onFocus = (e) => {
      if (window.innerWidth >= 768) return;
      const t = e.target;
      if (!t || !t.matches || !t.matches("input, textarea, select")) return;
      setTimeout(() => {
        try {
          const form = t.closest("form, .lace, .parchment");
          const submit = form && form.querySelector('button[type="submit"], [data-testid$="submit-button"], [data-testid$="save-button"]');
          (submit || t).scrollIntoView({ block: submit ? "end" : "center", behavior: "smooth" });
          if (submit) t.scrollIntoView({ block: "nearest", behavior: "smooth" });
        } catch {}
      }, 320);
    };
    document.addEventListener("focusin", onFocus);
    // When the on-screen keyboard resizes the visual viewport, re-run the keep-in-view check.
    const vv = window.visualViewport;
    const onVV = () => { const a = document.activeElement; if (a && a.matches && a.matches("input, textarea, select")) onFocus({ target: a }); };
    vv && vv.addEventListener("resize", onVV);
    // Scrollbar-free viewport width (Windows' permanent scrollbar makes 100vw too wide).
    const setVw = () => document.documentElement.style.setProperty("--vw", document.documentElement.clientWidth + "px");
    setVw();
    window.addEventListener("resize", setVw);
    return () => { document.removeEventListener("visibilitychange", sync); document.removeEventListener("focusin", onFocus); vv && vv.removeEventListener("resize", onVV); window.removeEventListener("resize", setVw); };
  }, []);
  return null;
}

function ScrollTop() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    if (pathname !== "/") window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const INTRO_SEEN_KEY = "secretsanta.intro_seen";

function RouteFlashExit() {
  const { pathname } = useLocation();
  const [showExit, setShowExit] = React.useState(false);
  const firstRender = React.useRef(true);
  React.useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    if (pathname === "/home") {
      try {
        if (sessionStorage.getItem(INTRO_SEEN_KEY) === "1") {
          setShowExit(true);
          const t = setTimeout(() => setShowExit(false), 320);
          return () => clearTimeout(t);
        }
      } catch {}
    }
  }, [pathname]);
  if (!showExit) return null;
  return <div className="route-flash-exit" aria-hidden="true" data-testid="welcome-transition-flash" />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollTop />
        <RouteFlashExit />
        <Toaster
          position="bottom-center"
          toastOptions={{
            style: { background: "#FBF4EA", color: "#3A0A12", border: "1.5px solid #E8B64C", fontFamily: "Averia Serif, Georgia, serif", fontSize: "1rem" },
          }}
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<Shell />}>
            <Route path="/home" element={<Home />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/join/:code" element={<JoinPage />} />
            <Route path="/groups" element={<RequireAuth><Groups /></RequireAuth>} />
            <Route path="/groups/:id" element={<RequireAuth><GroupDetail /></RequireAuth>} />
            <Route path="/groups/:id/draw" element={<RequireAuth><DrawPage /></RequireAuth>} />
            <Route path="/groups/:id/match-wishlist" element={<RequireAuth><MatchWishlist /></RequireAuth>} />
            <Route path="/groups/:id/quiz" element={<RequireAuth><TakeQuiz /></RequireAuth>} />
            <Route path="/groups/:id/quiz/edit" element={<RequireAuth><QuizBuilder /></RequireAuth>} />
            <Route path="/groups/:id/santas-list" element={<RequireAuth><SantasList /></RequireAuth>} />
            <Route path="/wishlist" element={<RequireAuth><Wishlist /></RequireAuth>} />
            <Route path="/judge" element={<RequireAuth><Judge /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
