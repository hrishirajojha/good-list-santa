import React, { useEffect, useRef, useState } from "react";

/*
 * Scroll intro — fast start, no waiting.
 *
 * - The video is set via `video.src` directly (no blob download) with
 *   preload="auto", playsInline, muted. Users can scroll immediately.
 * - A full-screen poster image sits behind the video and is also used as the
 *   video's own `poster`, so the first frame is on screen at once. There is no
 *   "Opening the snow globe..." loader.
 * - Scroll scrubs the video forward and backward. We only seek into what has
 *   downloaded (`video.buffered`); if the scroll races past, we hold on the
 *   last buffered frame and show a thin gold loading line at the bottom until
 *   the download catches up.
 * - Every frame the target time is eased by ~12% of the remaining distance so
 *   mouse-wheel jumps stay smooth.
 * - Only if the device can't play the 4K file (`video.error`) do we swap in
 *   the end still with the gold title and Enter button. "Skip intro" is in
 *   the corner from the start.
 */

const LANDSCAPE_VIDEO = "/videos/intro-landscape-4k.mp4";
const LANDSCAPE_POSTER = "/videos/intro-poster-landscape-4k.jpg";
const LANDSCAPE_END = "/videos/intro-end-landscape-4k.jpg";
const PORTRAIT_VIDEO = "/videos/intro-portrait-4k.mp4";
const PORTRAIT_POSTER = "/videos/intro-poster-portrait-4k.jpg";
const PORTRAIT_END = "/videos/intro-end-portrait-4k.jpg";
const TITLE = "Secret Santa";

const pickKind = () =>
  typeof window !== "undefined" && window.innerWidth / window.innerHeight < 1
    ? "tall"
    : "wide";
const assetsFor = (k) =>
  k === "tall"
    ? { video: PORTRAIT_VIDEO, poster: PORTRAIT_POSTER, end: PORTRAIT_END }
    : { video: LANDSCAPE_VIDEO, poster: LANDSCAPE_POSTER, end: LANDSCAPE_END };

export default function Intro({ onEnter }) {
  const introRef = useRef(null);
  const videoRef = useRef(null);
  const posterImgRef = useRef(null);
  const endRef = useRef(null);
  const hintRef = useRef(null);
  const loadingLineRef = useRef(null);
  const enterRef = useRef(null);
  const titleRef = useRef(null);
  const [kind, setKind] = useState(pickKind());
  const [failed, setFailed] = useState(false);
  const assets = assetsFor(kind);

  useEffect(() => {
    const STILL = [0.985, 1.0];
    const T1 = [0.992, 1.0];
    const ENTER_AT = 1.0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = introRef.current;
    const v = videoRef.current;
    if (!intro || !v) return;

    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const seg = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
    const lineOf = (el) => ({
      letters: [...el.querySelectorAll("span[data-l]")],
      caret: el.querySelector(".caret"),
    });
    const title = lineOf(titleRef.current);

    let alive = true;
    let duration = 15;
    let raf = 0;
    let current = 0;
    let waitingForBuffer = false;
    let filmEnd = 0.9; // recomputed from real scroll distance so the last 30vh of scroll is for the end screen
    let maxScroll = 1;
    let finalFrameAt = 0; // timestamp when video first reached its final frame
    let forceEnter = false;

    const vvHeight = () => (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    const recomputeLayout = () => {
      const docH = document.documentElement.scrollHeight;
      const vh = vvHeight();
      maxScroll = Math.max(1, docH - vh);
      const endMargin = 0.3 * vh; // 30vh of scroll after video ends
      filmEnd = clamp(1 - endMargin / maxScroll, 0.5, 0.99);
    };
    recomputeLayout();

    const onMeta = () => { duration = v.duration || duration; };
    const onError = () => { if (alive) setFailed(true); };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("error", onError);
    const onCanPlay = () => {
      v.play().then(() => v.pause()).catch(() => {});
      v.removeEventListener("canplay", onCanPlay);
    };
    v.addEventListener("canplay", onCanPlay);

    const bufferedEnd = () => {
      try {
        const b = v.buffered;
        for (let i = 0; i < b.length; i++) {
          if (b.start(i) <= 0.001) return b.end(i);
        }
        if (b.length > 0) return b.end(b.length - 1);
      } catch (e) {}
      return 0;
    };

    function progress() {
      const st = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      // Treat anything within 24px of bottom as 100% so the end is always reachable.
      if (maxScroll - st <= 24) return 1;
      return clamp(st / maxScroll, 0, 1);
    }
    function typeLine(line, p, range) {
      const n = line.letters.length;
      const k = reduce ? (p >= T1[0] ? n : 0) : Math.round(seg(p, range[0], range[1]) * n);
      line.letters.forEach((s, i) => s.classList.toggle("on", i < k));
      line.caret.classList.toggle("live", !reduce && k > 0 && k < n);
    }

    function frame() {
      if (!alive) return;
      const p = progress();
      const target = seg(p, 0, filmEnd) * Math.max(0, duration - 0.05);

      current += (target - current) * (reduce ? 1 : 0.12);
      if (Math.abs(target - current) < 0.001) current = target;

      const maxSeekable = bufferedEnd();
      let seekTo = current;
      const overran = current > maxSeekable + 0.05;
      if (overran) {
        seekTo = Math.max(0, maxSeekable - 0.05);
        waitingForBuffer = true;
      } else {
        waitingForBuffer = false;
      }
      if (!v.seeking && Math.abs(v.currentTime - seekTo) > 0.008) {
        v.currentTime = seekTo;
      }

      // Time-based fallback: once the video has actually reached its final
      // frame, show the title and Enter 600ms later even if the user has
      // stopped scrolling or the progress calculation under-shoots.
      const atFinal = duration > 0 && v.currentTime >= duration - 0.12;
      if (atFinal && !finalFrameAt) finalFrameAt = performance.now();
      const fallbackShow = finalFrameAt && (performance.now() - finalFrameAt) > 600;

      if (hintRef.current) hintRef.current.style.opacity = String(1 - seg(p, 0.01, 0.05));

      if (loadingLineRef.current) {
        const dur = Math.max(0.001, duration - 0.05);
        const bufFrac = Math.min(1, maxSeekable / dur);
        loadingLineRef.current.style.transform = `scaleX(${bufFrac.toFixed(4)})`;
        loadingLineRef.current.style.opacity = waitingForBuffer ? "1" : "0";
      }

      if (posterImgRef.current) {
        posterImgRef.current.style.opacity = v.readyState >= 2 ? "0" : "1";
      }

      // Title/end-still progress: use p unless the fallback is active.
      const effectiveP = fallbackShow || forceEnter ? 1 : p;
      if (endRef.current) endRef.current.style.opacity = String(seg(effectiveP, STILL[0], STILL[1]));
      typeLine(title, effectiveP, T1);
      if (enterRef.current) enterRef.current.classList.toggle("show", effectiveP >= (reduce ? T1[0] : ENTER_AT));
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // Handle resize and visualViewport changes (browser bar hiding/showing).
    let resizeTimer;
    const scheduleRecompute = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        recomputeLayout();
        const k = pickKind();
        if (k !== kind) setKind(k);
      }, 150);
    };
    window.addEventListener("resize", scheduleRecompute);
    window.addEventListener("orientationchange", scheduleRecompute);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", scheduleRecompute);
      window.visualViewport.addEventListener("scroll", scheduleRecompute);
    }

    // Tap-anywhere safety: tapping the final screen forces Enter visible.
    const onStageTap = (e) => {
      const p = progress();
      if (p < 0.8) return;
      // Already handled by the Enter link itself if user tapped it.
      if (e.target && e.target.closest(".enter")) return;
      forceEnter = true;
    };
    intro.addEventListener("click", onStageTap);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", scheduleRecompute);
      window.removeEventListener("orientationchange", scheduleRecompute);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", scheduleRecompute);
        window.visualViewport.removeEventListener("scroll", scheduleRecompute);
      }
      intro.removeEventListener("click", onStageTap);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("error", onError);
      v.removeEventListener("canplay", onCanPlay);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  // Record first-frame timing for inspection: window.__introFirstFrameMs
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const t0 = performance.now();
    const mark = () => {
      try {
        window.__introFirstFrameMs = Math.round(performance.now() - t0);
        window.__introVideoWidth = v.videoWidth;
        window.__introVideoHeight = v.videoHeight;
      } catch (e) {}
      v.removeEventListener("loadeddata", mark);
    };
    v.addEventListener("loadeddata", mark);
    return () => v.removeEventListener("loadeddata", mark);
  }, [kind]);

  const handleEnter = (e) => { e.preventDefault(); onEnter && onEnter(); };
  const letters = (text) => [...text].map((ch, i) => (<span key={i} data-l="1" aria-hidden="true">{ch}</span>));

  return (
    <section className="intro" id="intro" ref={introRef} aria-label="Snow globe intro" data-testid="intro-section">
      <a href="/home" className="skip-intro" onClick={handleEnter} data-testid="intro-skip-link">Skip intro</a>
      <div className="stage">
        {/* Full-screen poster image behind the video — paints at once so the first frame is there instantly. */}
        <img
          ref={posterImgRef}
          className="intro-poster-bg"
          src={assets.poster}
          alt=""
          aria-hidden="true"
          data-testid="intro-poster-bg"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 55%", opacity: 1, transition: "opacity .3s ease" }}
        />
        {!failed && (
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            poster={assets.poster}
            src={assets.video}
            aria-hidden="true"
            tabIndex={-1}
            data-testid="intro-video"
          />
        )}
        {/* End still — crossfaded in at the end, and the only visible visual if the video can't play at all. */}
        <img
          ref={endRef}
          className="intro-end-still"
          src={assets.end}
          alt=""
          aria-hidden="true"
          data-testid="intro-end-still"
          style={failed ? { opacity: 1 } : undefined}
        />
        <div className="vignette" />
        <div className="title">
          <h1 className="typed intro-title" ref={titleRef} data-testid="intro-title">
            <span className="sr-only">{TITLE}</span>
            {letters(TITLE)}
            <i className="caret" aria-hidden="true" />
            <span className="intro-sparkles" aria-hidden="true">
              {[
                { l: "6%",   t: "-10%", s: 16, d: 2.4, dl: 0.0 },
                { l: "22%",  t: "42%",  s: 12, d: 2.0, dl: 0.6 },
                { l: "40%",  t: "-12%", s: 10, d: 2.8, dl: 1.1 },
                { l: "52%",  t: "26%",  s: 14, d: 1.8, dl: 0.3 },
                { l: "66%",  t: "58%",  s: 11, d: 2.6, dl: 1.4 },
                { l: "78%",  t: "-8%",  s: 18, d: 3.2, dl: 0.9 },
                { l: "90%",  t: "32%",  s: 12, d: 2.2, dl: 1.7 },
                { l: "-2%",  t: "48%",  s: 10, d: 2.4, dl: 2.0 },
              ].map((p, i) => (
                <svg
                  key={i}
                  className="intro-sparkle"
                  viewBox="0 0 24 24"
                  style={{ left: p.l, top: p.t, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.dl}s` }}
                  aria-hidden="true"
                >
                  <path d="M12 0l1.8 8.2 8.2 1.8-8.2 1.8L12 24l-1.8-10.2L2 12l8.2-1.8z" />
                </svg>
              ))}
            </span>
          </h1>
          <a
            className={`enter xmas-btn${failed ? " show" : ""}`}
            ref={enterRef}
            href="/home"
            onClick={handleEnter}
            data-testid="intro-enter-button"
          >
            <span className="bulbs" aria-hidden="true" />
            <svg className="star" style={{ left: "7%", top: "30%" }} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 7.5 8 .6-6.1 5.2 1.9 7.9L12 18l-6.8 4.2 1.9-7.9L1 9.1l8-.6z" /></svg>
            <svg className="star" style={{ left: "12%", top: "58%", transform: "scale(.7)" }} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 7.5 8 .6-6.1 5.2 1.9 7.9L12 18l-6.8 4.2 1.9-7.9L1 9.1l8-.6z" /></svg>
            <svg className="star" style={{ right: "7%", top: "32%" }} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 7.5 8 .6-6.1 5.2 1.9 7.9L12 18l-6.8 4.2 1.9-7.9L1 9.1l8-.6z" /></svg>
            <svg className="star" style={{ right: "13%", top: "60%", transform: "scale(.7)" }} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3 7.5 8 .6-6.1 5.2 1.9 7.9L12 18l-6.8 4.2 1.9-7.9L1 9.1l8-.6z" /></svg>
            <span className="label">Enter</span>
            <svg className="snowcap" viewBox="0 0 372 44" preserveAspectRatio="none" aria-hidden="true">
              <path d="M8 30 C8 14 22 8 40 9 C58 2 84 4 104 10 C126 3 160 2 186 8 C214 1 252 3 276 10 C300 4 334 6 352 12 C366 14 368 24 362 30 C356 34 350 30 344 33 C340 40 332 41 330 33 C300 36 268 32 240 34 C236 42 226 43 224 34 C190 36 150 33 118 35 C114 41 104 42 102 34 C80 34 54 32 34 34 C26 36 14 38 8 30 Z" fill="#ffffff" />
              <path d="M30 13 C70 7 120 9 186 10 C250 7 310 8 346 15" stroke="#e8eef5" strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d="M20 28 C80 31 160 29 240 30 C290 30 330 30 356 26" stroke="#cdd8e4" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
            </svg>
          </a>
        </div>
        <div className="hint" ref={hintRef} data-testid="intro-scroll-hint">
          Scroll to open the snow globe<span className="line" aria-hidden="true" />
        </div>
        {/* Thin gold "catching-up" line at the bottom, only visible when scroll out-runs buffer. */}
        <div
          className="intro-loading-line"
          ref={loadingLineRef}
          aria-hidden="true"
          data-testid="intro-loading-line"
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: "linear-gradient(90deg, rgba(232,182,76,0) 0%, #E8B64C 35%, #F7D98A 50%, #E8B64C 65%, rgba(232,182,76,0) 100%)", transformOrigin: "0 50%", transform: "scaleX(0)", opacity: 0, transition: "opacity .2s ease", pointerEvents: "none", zIndex: 6 }}
        />
      </div>
    </section>
  );
}
