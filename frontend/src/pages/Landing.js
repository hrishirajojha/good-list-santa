import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Intro from "@/components/Intro";

const INTRO_SEEN_KEY = "secretsanta.intro_seen";

/**
 * The route "/" — shows the scroll-globe intro.
 * Enter (or Skip) plays a 0.6s velvet transition, then routes to /home.
 * If the intro has already been seen this session, we skip straight to /home.
 */
export default function Landing() {
  const navigate = useNavigate();
  const [fading, setFading] = useState(false);
  const fadeTimer = useRef(null);

  // Session memory: skip intro on repeat visits in the same tab.
  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_SEEN_KEY) === "1") {
        navigate("/home", { replace: true });
      }
    } catch {}
    return () => { if (fadeTimer.current) clearTimeout(fadeTimer.current); };
  }, [navigate]);

  const goWelcome = () => {
    try { sessionStorage.setItem(INTRO_SEEN_KEY, "1"); } catch {}
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { navigate("/home"); return; }
    setFading(true);
    // Fade to velvet for 300ms, then navigate — /home will complete the fade-out (another 300ms).
    fadeTimer.current = setTimeout(() => { navigate("/home"); }, 320);
  };

  return (
    <>
      <Intro onEnter={goWelcome} />
      <div className={`route-flash ${fading ? "on" : ""}`} aria-hidden="true" data-testid="intro-transition-flash" />
    </>
  );
}
