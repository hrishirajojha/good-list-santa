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
          position="top-center"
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
