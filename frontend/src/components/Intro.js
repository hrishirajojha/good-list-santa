import React, { useEffect, useRef } from "react";

/*
 * Scroll intro.
 * Pinned track; scroll scrubs the film (forward and backward), eased every frame.
 * Whole film fetched as a blob first, with an "Opening the snow globe…" bar.
 * At 97%–100% of scroll the end still crossfades in, then the title and Enter button appear.
 * Both films are 15 s at 24 fps with a keyframe on every frame, so no lite fallback is needed.
 */
// Desktop keeps the untransformed 4K films; phones get lighter encodes and small stills.
const isPhone = () => typeof window !== "undefined" && Math.min(window.innerWidth, window.innerHeight) < 768;
const slowNet = () => { try { const c = navigator.connection; return !!(c && (c.saveData || /(^|-)2g|3g/.test(c.effectiveType || ""))); } catch { return false; } };
// Computers pick by real pixel width (CSS px x devicePixelRatio): 2560+ gets 4K, below that 1080p.
// If the 4K film stalls or takes longer than 12 s, we drop to 1080p for the rest of the visit.
let force1080 = false;
const realWidth = () => Math.round(window.innerWidth * (window.devicePixelRatio || 1));
const SRC_FOR = (k) => {
  if (!isPhone()) {
    if (k === "tall") return "/videos/intro-portrait-4k.mp4";
    return !force1080 && realWidth() >= 2560 ? "/videos/intro-landscape-4k.mp4" : "/videos/intro-landscape-1080.mp4";
  }
  if (k === "tall") return slowNet() ? "/videos/intro-portrait-lite.mp4" : "/videos/intro-portrait-mobile.mp4";
  return "/videos/intro-landscape-1080.mp4";
};
const END_FOR = (k) => {
  if (!isPhone()) return k === "tall" ? "/videos/intro-end-portrait-4k.webp" : "/videos/intro-end-landscape-4k.webp";
  return k === "tall" ? "/videos/intro-end-portrait-small.webp" : "/videos/intro-end-landscape-small.webp";
};
const TITLE = "Secret Santa";

export default function Intro({ onEnter }) {
  const introRef = useRef(null);
  const videoRef = useRef(null);
  const endRef = useRef(null);
  const hintRef = useRef(null);
  const barRef = useRef(null);
  const loaderRef = useRef(null);
  const loadBarRef = useRef(null);
  const loadTextRef = useRef(null);
  const enterRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    // The last 30vh of scroll is reserved for the end still + title + Enter;
    // filmEnd is recomputed from the real scroll distance so it tracks the
    // address bar hiding/showing.
    let filmEnd = 0.94;
    let still = [0.97, 1.0];
    let t1 = [0.985, 1.0];
    const ENTER_AT = 1.0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const intro = introRef.current;
    const v = videoRef.current;
    if (!intro || !v) return;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const seg = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
    const lineOf = (el) => ({ letters: [...el.querySelectorAll("span[data-l]")], caret: el.querySelector(".caret") });
    const title = lineOf(titleRef.current);

    let alive = true, ready = false, duration = 15, kind = null, usingEmbed = false;
    let objectUrl = null, ctrl = null, raf = 0, current = 0, loadedSrc = null, seekStart = 0, slowSeeks = 0;
    let finalFrameAt = 0, forceEnter = false;
    let maxScroll = 1;
    const vvHeight = () => (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    const recomputeLayout = () => {
      const vh = vvHeight();
      maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      // Reserve 30vh of scroll for the title/Enter after the film ends.
      filmEnd = clamp(1 - (0.3 * vh) / maxScroll, 0.5, 0.99);
      still = [filmEnd, 1.0];
      t1 = [filmEnd + (1 - filmEnd) * 0.5, 1.0];
    };
    recomputeLayout();

    const pick = () => (window.innerWidth / window.innerHeight < 1 ? "tall" : "wide");
    const setLoader = (on) => loaderRef.current && loaderRef.current.classList.toggle("done", !on);

    function show(blob) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      v.src = objectUrl;
    }
    function embedded() {
      usingEmbed = true;
      v.src = SRC_FOR(kind || pick()); // stream directly if the whole file can't be fetched first
    }
    async function load(which, silent = false) {
      kind = which;
      if (endRef.current) endRef.current.src = END_FOR(which);
      if (!silent) {
        ready = false;
        setLoader(true);
        if (loadBarRef.current) loadBarRef.current.style.width = "0%";
      }
      if (ctrl) ctrl.abort();
      const my = (ctrl = new AbortController());
      const url = SRC_FOR(which);
      loadedSrc = url;
      let slowTimer = null;
      if (url.includes("-4k") && which === "wide") {
        slowTimer = setTimeout(() => { if (my === ctrl && !ready) { force1080 = true; load(which, silent); } }, 12000);
      }
      try {
        const res = await fetch(url, { signal: my.signal });
        if (!res.ok || !res.body) throw new Error("fetch");
        const total = +res.headers.get("content-length") || 0;
        const reader = res.body.getReader(), chunks = [];
        let got = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
          got += value.length;
          if (total && !silent && loadBarRef.current) loadBarRef.current.style.width = Math.round((got / total) * 100) + "%";
        }
        clearTimeout(slowTimer);
        if (!alive || my !== ctrl || kind !== which) return;
        show(new Blob(chunks, { type: "video/mp4" }));
      } catch (e) {
        clearTimeout(slowTimer);
        if (e && e.name === "AbortError") return;
        if (alive && !usingEmbed) embedded();
      }
    }

    const onMeta = () => { duration = v.duration || duration; };
    const onData = async () => {
      ready = true;
      try { await v.play(); v.pause(); } catch (e) {} // wakes up seeking on iOS
      v.currentTime = current;
      setLoader(false);
    };
    const onError = () => {
      if (!alive) return;
      if (!usingEmbed) embedded();
      else if (loadTextRef.current) loadTextRef.current.textContent = "The film couldn't load. Refresh the page to try again.";
    };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("loadeddata", onData);
    v.addEventListener("error", onError);
    const startTimer = setTimeout(() => load(pick()), 30);

    // Keep the phone fixes: recompute on resize, orientationchange, visualViewport changes.
    let resizeTimer;
    const scheduleRecompute = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        recomputeLayout();
        if (!usingEmbed && (pick() !== kind || SRC_FOR(pick()) !== loadedSrc)) load(pick());
      }, 250);
    };
    window.addEventListener("resize", scheduleRecompute);
    window.addEventListener("orientationchange", scheduleRecompute);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", scheduleRecompute);
      window.visualViewport.addEventListener("scroll", scheduleRecompute);
    }

    // Keep the phone fix: progress based on real scroll distance, with 24px snap.
    function progress() {
      const st = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
      if (maxScroll - st <= 24) return 1;
      return clamp(st / maxScroll, 0, 1);
    }
    function type(line, p, range) {
      const n = line.letters.length;
      const k = reduce ? (p >= t1[0] ? n : 0) : Math.round(seg(p, range[0], range[1]) * n);
      line.letters.forEach((s, i) => s.classList.toggle("on", i < k));
      line.caret.classList.toggle("live", !reduce && k > 0 && k < n);
    }
    function frame() {
      if (!alive) return;
      const p = progress();
      const target = seg(p, 0, filmEnd) * Math.max(0, duration - 0.05);
      // Ease ~12% of the remaining distance per frame so 100px mouse-wheel jumps still glide.
      current += (target - current) * (reduce ? 1 : 0.12);
      if (Math.abs(target - current) < 0.001) current = target;
      if (ready && v.seeking && seekStart && performance.now() - seekStart > 450 && loadedSrc && loadedSrc.includes("landscape-4k")) {
        if (++slowSeeks >= 4 && !force1080) { force1080 = true; slowSeeks = 0; load(kind, true); }
        seekStart = performance.now();
      }
      if (ready && !v.seeking && Math.abs(v.currentTime - current) > 0.008) { v.currentTime = current; seekStart = performance.now(); }

      // Time-based fallback: 600 ms after the video reaches its final frame, force the end on.
      const atFinal = duration > 0 && ready && v.currentTime >= duration - 0.12;
      if (atFinal && !finalFrameAt) finalFrameAt = performance.now();
      const fallbackShow = finalFrameAt && (performance.now() - finalFrameAt) > 600;
      const effectiveP = fallbackShow || forceEnter ? 1 : p;

      if (hintRef.current) hintRef.current.style.opacity = String(1 - seg(p, 0.01, 0.05));
      if (barRef.current) {
        barRef.current.style.transform = "scaleX(" + seg(p, 0, filmEnd).toFixed(4) + ")";
        barRef.current.style.opacity = String(0.8 * (1 - seg(p, filmEnd, filmEnd + 0.01)));
      }
      if (endRef.current) endRef.current.style.opacity = String(seg(effectiveP, still[0], still[1]));
      type(title, effectiveP, t1);
      if (enterRef.current) enterRef.current.classList.toggle("show", effectiveP >= (reduce ? t1[0] : ENTER_AT));
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // Tap-anywhere safety: tapping the final screen forces Enter visible.
    const onStageTap = (e) => {
      const p = progress();
      if (p < 0.8) return;
      if (e.target && e.target.closest(".enter")) return;
      forceEnter = true;
    };
    intro.addEventListener("click", onStageTap);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      clearTimeout(resizeTimer);
      if (ctrl) ctrl.abort();
      window.removeEventListener("resize", scheduleRecompute);
      window.removeEventListener("orientationchange", scheduleRecompute);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener("resize", scheduleRecompute);
        window.visualViewport.removeEventListener("scroll", scheduleRecompute);
      }
      intro.removeEventListener("click", onStageTap);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("loadeddata", onData);
      v.removeEventListener("error", onError);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const handleEnter = (e) => {
    e.preventDefault();
    onEnter && onEnter();
  };

  const letters = (text) =>
    [...text].map((ch, i) => (
      <span key={i} data-l="1" aria-hidden="true">{ch}</span>
    ));

  return (
    <section className="intro" id="intro" ref={introRef} aria-label="Snow globe intro" data-testid="intro-section">
      <a href="/home" className="skip-intro" onClick={handleEnter} data-testid="intro-skip-link">Skip intro</a>
      <div className="stage">
        <video ref={videoRef} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} data-testid="intro-video" />
        <img ref={endRef} className="intro-end-still" alt="" aria-hidden="true" data-testid="intro-end-still" />
        <div className="vignette" />
        <div className="title">
          <h1 className="typed intro-title" ref={titleRef} data-text={TITLE} data-testid="intro-title">
            <span className="sr-only">{TITLE}</span>
            {letters(TITLE)}
            <i className="caret" aria-hidden="true" />
            <span className="intro-sparkles" aria-hidden="true">
              {[
                { l: "6%",   t: "-10%", s: 18, d: 2.4, dl: 0.0 },
                { l: "22%",  t: "42%",  s: 14, d: 2.0, dl: 0.6 },
                { l: "40%",  t: "-12%", s: 12, d: 2.8, dl: 1.1 },
                { l: "52%",  t: "26%",  s: 16, d: 1.8, dl: 0.3 },
                { l: "66%",  t: "58%",  s: 13, d: 2.6, dl: 1.4 },
                { l: "78%",  t: "-8%",  s: 22, d: 3.2, dl: 0.9 },
                { l: "90%",  t: "32%",  s: 14, d: 2.2, dl: 1.7 },
                { l: "-2%",  t: "48%",  s: 12, d: 2.4, dl: 2.0 },
                { l: "16%",  t: "72%",  s: 15, d: 2.6, dl: 0.4 },
                { l: "48%",  t: "-16%", s: 20, d: 2.3, dl: 1.9 },
                { l: "72%",  t: "76%",  s: 10, d: 2.8, dl: 1.2 },
              ].map((p, i) => (
                <svg
                  key={i}
                  className="intro-sparkle"
                  viewBox="0 0 24 24"
                  style={{
                    left: p.l,
                    top: p.t,
                    width: p.s,
                    height: p.s,
                    animationDuration: `${p.d}s`,
                    animationDelay: `${p.dl}s`,
                  }}
                  aria-hidden="true"
                >
                  <path d="M12 0l1.8 8.2 8.2 1.8-8.2 1.8L12 24l-1.8-10.2L2 12l8.2-1.8z" />
                </svg>
              ))}
            </span>
          </h1>
          <a className="enter xmas-btn" ref={enterRef} href="/home" onClick={handleEnter} data-testid="intro-enter-button">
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
        <div className="progress-line" ref={barRef} aria-hidden="true" data-testid="intro-progress-line" />
        <div className="loader" ref={loaderRef} role="status" aria-live="polite" data-testid="intro-loader">
          <div>
            <span ref={loadTextRef}>Opening the snow globe{"\u2026"}</span>
            <span className="bar"><i ref={loadBarRef} /></span>
          </div>
        </div>
      </div>
    </section>
  );
}
