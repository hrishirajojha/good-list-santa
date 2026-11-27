import React, { useEffect, useRef } from "react";

/*
 * Scroll intro — a faithful React port of intro-reference.html.
 * Pinned 560vh track; scroll scrubs the film (forward and backward), eased every frame.
 * Whole film fetched as a blob first, with an "Opening the snow globe…" bar.
 * Phones: if the 4K portrait film takes > 4 s, or seeking stutters, swap to the 1080×1920 all-keyframe copy.
 */
const SRC = {
  wide: "/videos/intro-landscape-4k.mp4",
  tall: "/videos/intro-portrait-4k.mp4",
  tallLite: "/videos/intro-portrait-1080.mp4",
};
const TITLE = "Secret Santa";

export default function Intro({ onPast }) {
  const introRef = useRef(null);
  const videoRef = useRef(null);
  const scrimRef = useRef(null);
  const hintRef = useRef(null);
  const barRef = useRef(null);
  const loaderRef = useRef(null);
  const loadBarRef = useRef(null);
  const loadTextRef = useRef(null);
  const enterRef = useRef(null);
  const titleRef = useRef(null);
  const onPastRef = useRef(onPast);
  onPastRef.current = onPast;

  useEffect(() => {
    const FILM_END = 0.78;
    const T1 = [0.8, 0.86], ENTER_AT = 0.875;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isPhone = window.matchMedia("(pointer: coarse)").matches && Math.min(window.screen.width, window.screen.height) <= 900;
    const intro = introRef.current;
    const v = videoRef.current;
    const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
    const seg = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
    const lineOf = (el) => ({ letters: [...el.querySelectorAll("span[data-l]")], caret: el.querySelector(".caret") });
    const title = lineOf(titleRef.current);

    let alive = true, ready = false, duration = 15, kind = null, lite = false, usingEmbed = false;
    let objectUrl = null, ctrl = null, slowTimer = null, raf = 0, current = 0, past = false;
    const pick = () => (window.innerWidth / window.innerHeight < 1 ? "tall" : "wide");
    const srcFor = (k) => (k === "tall" && lite ? SRC.tallLite : SRC[k]);
    const setLoader = (on) => loaderRef.current && loaderRef.current.classList.toggle("done", !on);

    function show(blob) {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      v.src = objectUrl;
    }
    function embedded() {
      usingEmbed = true;
      v.src = srcFor(kind || pick()); // stream directly if the whole file can't be fetched first
    }
    async function load(which, silent = false) {
      kind = which;
      if (!silent) {
        ready = false;
        setLoader(true);
        loadBarRef.current.style.width = "0%";
      }
      if (ctrl) ctrl.abort();
      const my = (ctrl = new AbortController());
      clearTimeout(slowTimer);
      if (isPhone && which === "tall" && !lite) {
        // 4K portrait taking too long on a phone: switch to the 1080×1920 copy
        slowTimer = setTimeout(() => {
          if (ctrl === my && alive) {
            lite = true;
            my.abort();
            load("tall", silent);
          }
        }, 4000);
      }
      try {
        const res = await fetch(srcFor(which), { signal: my.signal });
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
        if (!alive || my !== ctrl || kind !== which) return;
        clearTimeout(slowTimer);
        show(new Blob(chunks, { type: "video/mp4" }));
      } catch (e) {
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
      else if (loadTextRef.current) loadTextRef.current.textContent = "The film couldn’t load. Refresh the page to try again.";
    };
    // Stutter watch (phones, 4K portrait): slow seeks mean the decoder can't keep up.
    let seekStart = 0;
    const seekTimes = [];
    const onSeeking = () => { seekStart = performance.now(); };
    const onSeeked = () => {
      if (!seekStart) return;
      const dt = performance.now() - seekStart;
      seekStart = 0;
      if (!(isPhone && kind === "tall" && !lite && !usingEmbed && ready)) return;
      seekTimes.push(dt);
      if (seekTimes.length > 12) seekTimes.shift();
      if (seekTimes.length >= 8) {
        const median = [...seekTimes].sort((a, b) => a - b)[Math.floor(seekTimes.length / 2)];
        if (median > 140) {
          lite = true;
          seekTimes.length = 0;
          load("tall", true);
        }
      }
    };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("loadeddata", onData);
    v.addEventListener("error", onError);
    v.addEventListener("seeking", onSeeking);
    v.addEventListener("seeked", onSeeked);
    const startTimer = setTimeout(() => load(pick()), 30);
    let resizeTimer;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (!usingEmbed && pick() !== kind) load(pick()); }, 300);
    };
    window.addEventListener("resize", onResize);

    function progress() {
      const r = intro.getBoundingClientRect();
      const span = intro.offsetHeight - window.innerHeight;
      return span > 0 ? clamp(-r.top / span, 0, 1) : 0;
    }
    function type(line, p, range) {
      const n = line.letters.length;
      const k = reduce ? (p >= T1[0] ? n : 0) : Math.round(seg(p, range[0], range[1]) * n);
      line.letters.forEach((s, i) => s.classList.toggle("on", i < k));
      line.caret.classList.toggle("live", !reduce && k > 0 && k < n);
    }
    function frame() {
      if (!alive) return;
      const p = progress();
      const target = seg(p, 0, FILM_END) * Math.max(0, duration - 0.05);
      current += (target - current) * (reduce ? 1 : 0.16);
      if (Math.abs(target - current) < 0.001) current = target;
      if (ready && !v.seeking && Math.abs(v.currentTime - current) > 0.008) v.currentTime = current;

      hintRef.current.style.opacity = String(1 - seg(p, 0.01, 0.05));
      barRef.current.style.transform = "scaleX(" + seg(p, 0, FILM_END).toFixed(4) + ")";
      barRef.current.style.opacity = String(0.8 * (1 - seg(p, FILM_END, FILM_END + 0.02)));
      scrimRef.current.style.opacity = String(seg(p, 0.76, 0.82));
      type(title, p, T1);
      enterRef.current.classList.toggle("show", p >= (reduce ? T1[0] : ENTER_AT));
      const nowPast = intro.getBoundingClientRect().bottom < window.innerHeight * 0.6;
      if (nowPast !== past) {
        past = nowPast;
        onPastRef.current && onPastRef.current(past);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearTimeout(startTimer);
      clearTimeout(slowTimer);
      clearTimeout(resizeTimer);
      if (ctrl) ctrl.abort();
      window.removeEventListener("resize", onResize);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("loadeddata", onData);
      v.removeEventListener("error", onError);
      v.removeEventListener("seeking", onSeeking);
      v.removeEventListener("seeked", onSeeked);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  const goHome = (e) => {
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("home").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  const letters = (text) =>
    [...text].map((ch, i) => (
      <span key={i} data-l="1" aria-hidden="true">{ch}</span>
    ));

  return (
    <section className="intro" id="intro" ref={introRef} aria-label="Snow globe intro" data-testid="intro-section">
      <a href="#home" className="skip-intro" onClick={goHome} data-testid="intro-skip-link">Skip the intro</a>
      <div className="stage">
        <video ref={videoRef} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} data-testid="intro-video" />
        <div className="vignette" />
        <div className="scrim" ref={scrimRef} />
        <div className="title">
          <h1 className="typed" ref={titleRef} data-testid="intro-title">
            <span className="sr-only">{TITLE}</span>
            {letters(TITLE)}
            <i className="caret" aria-hidden="true" />
          </h1>
          <a className="enter xmas-btn" ref={enterRef} href="#home" onClick={goHome} data-testid="intro-enter-button">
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
            <span ref={loadTextRef}>Opening the snow globe…</span>
            <span className="bar"><i ref={loadBarRef} /></span>
          </div>
        </div>
      </div>
    </section>
  );
}
