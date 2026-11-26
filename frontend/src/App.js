import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, Outlet } from "react-router-dom";
import "@/App.css";
import { Toaster } from "sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Header, Footer } from "@/components/Chrome";
import { Snow } from "@/components/Snow";
import { Spinner } from "@/components/Decor";
import Landing from "@/pages/Landing";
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

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollTop />
        <Toaster
          position="top-center"
          toastOptions={{
            style: { background: "#FBF4EA", color: "#3A0A12", border: "1.5px solid #E8B64C", fontFamily: "Lora, Georgia, serif", fontSize: "1rem" },
          }}
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<Shell />}>
            <Route path="/signin" element={<SignIn />} />
            <Route path="/join/:code" element={<JoinPage />} />
            <Route path="/groups" element={<RequireAuth><Groups /></RequireAuth>} />
            <Route path="/groups/:id" element={<RequireAuth><GroupDetail /></RequireAuth>} />
            <Route path="/groups/:id/draw" element={<RequireAuth><DrawPage /></RequireAuth>} />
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
