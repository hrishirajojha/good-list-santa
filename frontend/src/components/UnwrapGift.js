import React, { useEffect, useMemo, useRef, useState } from "react";
import { SantaMood } from "@/components/Decor";
import { cleanHeading } from "@/lib/text";

/**
 * Self-contained gift unwrap experience.
 *
 * - All setup (paper canvas, bow drawing, idle tug, event listeners) runs inside
 *   useEffect AFTER the DOM is mounted. Everything is reached through refs; we
 *   never touch document.getElementById.
 * - SVG ids are prefixed with "gift-" so they cannot clash with gradients on the
 *   house page or any other SVG in the document.
 * - Layout (hint, 84px gap, gift, 28px gap, button) is set with inline styles so
 *   global .gift / .unwrap rules in App.css cannot distort it.
 * - The wrapping paper only renders once the harlequin pattern has loaded AND
 *   the gift box has a non-zero rect. If the image fails, we still paint the
 *   paper with solid #7A1020 so the card stays hidden until it is unwrapped.
 */

const WRAP_URL = "/patterns/harlequin-berry.png";
const SOLID_WRAP = "#7A1020";

export default function UnwrapGift({
  open,
  onClose,
  match,
  group,
  onOpened,
  alreadyOpened: initialAlreadyOpened,
  groupId,
}) {
  const unwrapRef = useRef(null);
  const giftRef = useRef(null);
  const bowsvgRef = useRef(null);
  const bowGRef = useRef(null);
  const paperRef = useRef(null);
  const rimRef = useRef(null);
  const lidRef = useRef(null);

  // bow path element refs — avoids any getElementById
  const loopLRef = useRef(null);
  const loopRRef = useRef(null);
  const tailLRef = useRef(null);
  const tailRRef = useRef(null);
  const shineRef = useRef(null);
  const knotRef = useRef(null);
  const grabRef = useRef(null);
  const cueArrowRef = useRef(null);
  const cueTextRef = useRef(null);

  const apiRef = useRef({});

  const forceFresh = useMemo(() => {
    if (typeof window === "undefined") return false;
    try {
      return new URLSearchParams(window.location.search).get("unwrap") === "1";
    } catch {
      return false;
    }
  }, []);
  const initialStage = forceFresh ? "wrapped" : (initialAlreadyOpened ? "revealed" : "wrapped");
  const [stage, setStage] = useState(initialStage);
  const [resetKey, setResetKey] = useState(0);
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hint =
    stage === "wrapped" ? "Pull the bow to untie the ribbon."
    : stage === "untying" ? "Hold tight\u2026"
    : stage === "tearing" ? "Now tear the paper open. Drag across it."
    : "Shh! Top secret.";

  useEffect(() => {
    if (!open) return;
    const onEsc = (e) => { if (e.key === "Escape") { e.preventDefault(); onClose && onClose(); } };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => unwrapRef.current && unwrapRef.current.focus({ preventScroll: true }), 50);
    return () => clearTimeout(t);
  }, [open]);

  // Keep legacy and new classes on gift so animations in global CSS still trigger.
  useEffect(() => {
    const gift = giftRef.current;
    if (!gift) return;
    gift.classList.remove("wrapped", "untying", "tearing", "revealed", "untied", "done");
    gift.classList.add(stage);
    if (stage === "tearing" || stage === "revealed") gift.classList.add("untied");
    if (stage === "revealed") gift.classList.add("done");
  }, [stage, open, resetKey]);

  // ---- Main effect: animations, canvas, listeners ---------------------------
  useEffect(() => {
    if (!open) return;
    const gift = giftRef.current;
    const bowsvg = bowsvgRef.current;
    const bowG = bowGRef.current;
    const loopL = loopLRef.current;
    const loopR = loopRRef.current;
    const tailL = tailLRef.current;
    const tailR = tailRRef.current;
    const shine = shineRef.current;
    const knot = knotRef.current;
    const grab = grabRef.current;
    const cueArrow = cueArrowRef.current;
    const cueText = cueTextRef.current;

    if (!gift || !bowsvg || !bowG || !loopL || !loopR || !tailL || !tailR || !shine || !knot || !grab) {
      // eslint-disable-next-line no-console
      console.error("[UnwrapGift] one or more gift elements are missing", { gift: !!gift, bowsvg: !!bowsvg, bowG: !!bowG, loopL: !!loopL, loopR: !!loopR, tailL: !!tailL, tailR: !!tailR, shine: !!shine, knot: !!knot, grab: !!grab });
      return;
    }

    const C = { x: 180, y: 6 }, T0 = { x: 58, y: 92 };
    let P = 0, drag = null, pull = { x: 0, y: 0 }, anim = null, alive = true;
    let stageLocal = initialStage;
    let tearing = false, last = null, holes = 0, flaps = 0;
    let pctx, rctx, bigM, smallM, pattern, W = 0, H = 0, dpr = 1;
    let paperReady = false;

    const ribbonPath = (x1, y1, x2, y2, sag) => {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag;
      return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    };
    const drawBow = (p, pv) => {
      const k = 16 * p, lw = 98 * Math.pow(1 - p, 1.15) + 3, lh = 54 * (1 - p) + 3, cx = C.x, cy = C.y;
      const loop = (dir, kx) => {
        const x = cx + kx;
        return `M${x} ${cy} C${x + dir * 0.35 * lw} ${cy - 1.35 * lh} ${x + dir * 1.15 * lw} ${cy - 1.1 * lh} ${x + dir * lw} ${cy - 0.05 * lh} C${x + dir * 1.05 * lw} ${cy + 0.65 * lh} ${x + dir * 0.3 * lw} ${cy + 0.45 * lh} ${x} ${cy} Z`;
      };
      loopL.setAttribute("d", loop(-1, k * 0.4));
      loopR.setAttribute("d", loop(1, k));
      shine.setAttribute("d",
        `M${cx - 0.75 * lw} ${cy - 0.7 * lh} Q${cx - 0.4 * lw} ${cy - 0.95 * lh} ${cx - 0.15 * lw} ${cy - 0.35 * lh} ` +
        `M${cx + k + 0.75 * lw} ${cy - 0.7 * lh} Q${cx + k + 0.4 * lw} ${cy - 0.95 * lh} ${cx + k + 0.15 * lw} ${cy - 0.35 * lh}`
      );
      knot.setAttribute("cx", cx + k * 0.7); knot.setAttribute("cy", cy);
      knot.setAttribute("rx", (15 * (1 - 0.45 * p)).toFixed(1));
      knot.setAttribute("ry", (13 * (1 - 0.35 * p)).toFixed(1));
      const lx2 = cx - T0.x - 6 * p, ly2 = cy + T0.y + 26 * p;
      tailL.setAttribute("d", ribbonPath(cx - 4, cy + 6, lx2, ly2, 10));
      const ex = cx + T0.x + pv.x, ey = cy + T0.y + pv.y;
      tailR.setAttribute("d", ribbonPath(cx + k + 4, cy + 6, ex, ey, 22 * (1 - p)));
      grab.setAttribute("cx", ex); grab.setAttribute("cy", ey);
      if (cueArrow) cueArrow.setAttribute("d", `M${ex + 26} ${ey + 6} q24 10 30 34 m0 0 l-9 -6 m9 6 l3 -10`);
      if (cueText) { cueText.setAttribute("x", ex + 26 + 16); cueText.setAttribute("y", ey + 6 - 2); }
    };
    const toUnits = (e) => {
      const pt = bowsvg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(bowsvg.getScreenCTM().inverse());
    };
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeBack = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
    const tween = (from, to, ms, ease, onDone) => {
      cancelAnimationFrame(anim);
      const t0 = performance.now();
      const step = (now) => {
        if (!alive) return;
        const t = Math.min(1, (now - t0) / ms), e = ease(t);
        P = from.p + (to.p - from.p) * e;
        pull = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        drawBow(P, pull);
        if (t < 1) anim = requestAnimationFrame(step);
        else if (onDone) onDone();
      };
      anim = requestAnimationFrame(step);
    };
    const puffs = () => {
      if (reduce) return;
      for (let i = 0; i < 18; i++) {
        const d = document.createElement("span"), a = Math.random() * Math.PI * 2, dist = 30 + Math.random() * 60;
        d.className = "puff";
        d.style.left = "50%"; d.style.top = "50%";
        d.style.background = i % 2 ? "#f5d98a" : "#fff4d6";
        d.style.setProperty("--tx", (Math.cos(a) * dist).toFixed(0) + "px");
        d.style.setProperty("--ty", (Math.sin(a) * dist).toFixed(0) + "px");
        gift.append(d);
        setTimeout(() => d.remove(), 900);
      }
    };

    // ---------- paper setup ----------
    const img = new Image();
    let imgLoaded = false, imgFailed = false;
    img.onload = () => { imgLoaded = true; if (needsPaint) setupPaper(); };
    img.onerror = () => {
      imgFailed = true;
      // eslint-disable-next-line no-console
      console.error("[UnwrapGift] failed to load wrapping pattern", WRAP_URL);
      if (needsPaint) setupPaper();
    };
    img.src = WRAP_URL;
    if (lidRef.current) {
      lidRef.current.style.backgroundImage = `linear-gradient(rgba(0,0,0,.12), rgba(0,0,0,.12)), url('${WRAP_URL}')`;
      lidRef.current.style.backgroundColor = SOLID_WRAP;
    }

    const render = () => {
      if (!pctx || !W || !H) return;
      pctx.globalCompositeOperation = "source-over";
      pctx.clearRect(0, 0, W, H);
      if (pattern) {
        pctx.fillStyle = pattern;
        pctx.fillRect(0, 0, W, H);
        pctx.fillStyle = "rgba(0,0,0,0.06)";
        pctx.fillRect(0, 0, W, H);
      } else {
        // Fallback: solid wine so the card stays hidden until unwrapped.
        pctx.fillStyle = SOLID_WRAP;
        pctx.fillRect(0, 0, W, H);
      }
      pctx.globalCompositeOperation = "destination-out";
      pctx.drawImage(bigM, 0, 0);
      rctx.globalCompositeOperation = "source-over"; rctx.clearRect(0, 0, W, H);
      const g = rctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#ece3d6");
      rctx.fillStyle = g; rctx.fillRect(0, 0, W, H);
      rctx.globalCompositeOperation = "destination-in"; rctx.drawImage(bigM, 0, 0);
      rctx.globalCompositeOperation = "destination-out"; rctx.drawImage(smallM, 0, 0);
    };
    const jag = (ctx, x, y, r, seed) => {
      ctx.beginPath();
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2, k = 0.72 + 0.4 * Math.abs(Math.sin(seed * 12.9 + i * 7.3));
        const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    };
    const addFlap = (x, y, r) => {
      const a = Math.random() * Math.PI * 2, f = document.createElement("div");
      const size = 26 + Math.random() * 22;
      f.className = "flap";
      f.style.width = f.style.height = size + "px";
      f.style.left = (x + Math.cos(a) * r * 1.05 - size / 2) + "px";
      f.style.top = (y + Math.sin(a) * r * 1.05 - size / 2) + "px";
      f.style.background = pattern
        ? `url('${WRAP_URL}') ${Math.round(Math.random() * 200)}px ${Math.round(Math.random() * 200)}px / 140px auto`
        : SOLID_WRAP;
      const pts = Array.from({ length: 7 }, (_, i) => {
        const t = (i / 7) * Math.PI * 2, k = 0.6 + Math.random() * 0.4;
        return (50 + Math.cos(t) * 50 * k).toFixed(0) + "% " + (50 + Math.sin(t) * 50 * k).toFixed(0) + "%";
      });
      f.style.clipPath = "polygon(" + pts.join(",") + ")";
      f.style.transform = "rotate(" + (a * 57.3 + 90) + "deg) perspective(120px) rotateX(" + (35 + Math.random() * 30) + "deg)";
      gift.append(f); flaps++;
    };
    const hole = (x, y) => {
      if (!bigM || !smallM) return;
      const r = (24 + Math.random() * 18) * dpr, s = Math.random() * 100;
      jag(bigM.getContext("2d"), x, y, r * 1.28, s);
      jag(smallM.getContext("2d"), x, y, r, s + 3);
      holes++;
      if (flaps < 34 && Math.random() < 0.4) addFlap(x / dpr, y / dpr, r / dpr);
    };
    const cleared = () => {
      if (!smallM) return 0;
      const d = smallM.getContext("2d").getImageData(0, 0, W, H).data;
      let on = 0, n = 0;
      for (let i = 3; i < d.length; i += 4 * 97) { n++; if (d[i] > 0) on++; }
      return on / n;
    };

    let needsPaint = true;
    let retryCount = 0;
    const MAX_RETRIES = 60; // up to ~1s
    const setupPaper = () => {
      if (!alive) return false;
      const r = gift.getBoundingClientRect();
      // Must have a laid-out box and the image state settled (loaded or failed).
      if (r.width < 4 || r.height < 4 || (!imgLoaded && !imgFailed)) {
        retryCount++;
        if (retryCount > MAX_RETRIES) {
          // eslint-disable-next-line no-console
          console.error("[UnwrapGift] setupPaper gave up waiting for layout/image", { w: r.width, h: r.height, imgLoaded, imgFailed });
          return false;
        }
        requestAnimationFrame(setupPaper);
        return false;
      }
      needsPaint = false;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
      const paper = paperRef.current, rim = rimRef.current;
      if (!paper || !rim) return false;
      for (const c of [paper, rim]) { c.width = W; c.height = H; }
      pctx = paper.getContext("2d"); rctx = rim.getContext("2d");
      bigM = document.createElement("canvas"); smallM = document.createElement("canvas");
      bigM.width = smallM.width = W; bigM.height = smallM.height = H;
      if (imgLoaded) {
        try {
          pattern = pctx.createPattern(img, "repeat");
          if (pattern && pattern.setTransform) pattern.setTransform(new DOMMatrix().scale(dpr * 0.55));
        } catch { pattern = null; }
      } else {
        pattern = null;
      }
      render();
      paperReady = true;
      return true;
    };
    const starterTear = () => {
      if (!paperReady) setupPaper();
      const cx = W * 0.5, cy = H * 0.52;
      for (let i = 0; i < 3; i++) hole(cx + (Math.random() - 0.5) * 30 * dpr, cy + (Math.random() - 0.5) * 30 * dpr);
      render();
    };

    const confetti = () => {
      if (reduce) return;
      const cols = ["#e8b64c", "#c41e3a", "#fbf4ea", "#2f6b45", "#f4c9d1"];
      const host = unwrapRef.current; if (!host) return;
      for (let i = 0; i < 90; i++) {
        const c = document.createElement("span"), a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 320;
        c.className = "confetti";
        c.style.background = cols[i % cols.length];
        c.style.borderRadius = i % 3 ? "2px" : "50%";
        c.style.setProperty("--tx", (Math.cos(a) * d).toFixed(0) + "px");
        c.style.setProperty("--ty", (Math.sin(a) * d + 260).toFixed(0) + "px");
        c.style.setProperty("--r", (Math.random() * 720 - 360).toFixed(0) + "deg");
        c.style.animationDelay = (Math.random() * 0.15).toFixed(2) + "s";
        host.append(c);
        setTimeout(() => c.remove(), 1900);
      }
    };
    const reveal = () => { if (stageLocal === "revealed") return; stageLocal = "revealed"; setStage("revealed"); confetti(); onOpened && onOpened(); };

    const untie = () => {
      if (stageLocal !== "wrapped") return;
      stageLocal = "untying"; setStage("untying");
      const finishUntie = () => {
        puffs();
        setTimeout(() => {
          if (!alive) return;
          stageLocal = "tearing"; setStage("tearing");
          starterTear();
        }, reduce ? 0 : 900);
      };
      if (reduce) { drawBow(1, pull); finishUntie(); return; }
      const len = Math.hypot(pull.x, pull.y) || 1;
      const dir = { x: (pull.x || 60) / len, y: (pull.y || 80) / len };
      tween({ p: P, x: pull.x, y: pull.y }, { p: 1, x: pull.x + dir.x * 70, y: pull.y + dir.y * 70 }, 260, easeOut, finishUntie);
    };
    const finishPaper = () => {
      if (stageLocal !== "tearing") return;
      if (reduce) { reveal(); return; }
      let i = 0; const total = 60;
      const step = () => {
        if (!alive) return;
        const t = i / total, a = t * Math.PI * 7, rr = (0.08 + 0.36 * t) * W;
        hole(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr);
        render();
        if (++i < total) requestAnimationFrame(step); else reveal();
      };
      step();
    };
    const resetGift = () => {
      cancelAnimationFrame(anim);
      stageLocal = "wrapped"; P = 0; pull = { x: 0, y: 0 }; drag = null; tearing = false;
      gift.querySelectorAll(".flap, .puff").forEach((n) => n.remove());
      unwrapRef.current && unwrapRef.current.querySelectorAll(".confetti").forEach((n) => n.remove());
      gift.querySelectorAll(".rib, .lid").forEach((n) => { n.style.animation = "none"; void n.getBoundingClientRect(); n.style.animation = ""; });
      bowG.style.animation = "none"; void bowG.getBoundingClientRect(); bowG.style.animation = "";
      holes = 0; flaps = 0; paperReady = false; needsPaint = true; retryCount = 0;
      try { if (paperRef.current) paperRef.current.getContext("2d").clearRect(0, 0, paperRef.current.width, paperRef.current.height); } catch {}
      try { if (rimRef.current) rimRef.current.getContext("2d").clearRect(0, 0, rimRef.current.width, rimRef.current.height); } catch {}
      drawBow(0, pull);
      setStage("wrapped");
      requestAnimationFrame(() => { setupPaper(); requestAnimationFrame(idle); });
    };

    // ---- bow interaction ----
    const onDown = (e) => {
      if (stageLocal !== "wrapped") return;
      cancelAnimationFrame(anim);
      const u = toUnits(e);
      drag = { x: u.x - pull.x, y: u.y - pull.y };
      bowsvg.classList.add("dragging");
      try { bowG.setPointerCapture(e.pointerId); } catch {}
    };
    const onMove = (e) => {
      if (!drag) return;
      const u = toUnits(e);
      let vx = u.x - drag.x, vy = u.y - drag.y;
      const L = Math.hypot(vx, vy), max = 190;
      if (L > max) { vx *= max / L; vy *= max / L; }
      pull = { x: vx, y: vy };
      P = Math.min(1, Math.hypot(vx, vy) / 160);
      drawBow(P, pull);
    };
    const release = () => {
      if (!drag) return;
      drag = null;
      bowsvg.classList.remove("dragging");
      if (P >= 0.6) untie();
      else tween({ p: P, x: pull.x, y: pull.y }, { p: 0, x: 0, y: 0 }, 420, easeBack);
    };
    const onKey = (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); untie(); }
    };
    bowG.addEventListener("pointerdown", onDown);
    bowG.addEventListener("pointermove", onMove);
    bowG.addEventListener("pointerup", release);
    bowG.addEventListener("pointercancel", release);
    bowG.addEventListener("keydown", onKey);

    // ---- paper tear ----
    const localPt = (e) => {
      const rect = paperRef.current.getBoundingClientRect();
      return { x: (e.clientX - rect.left) * dpr, y: (e.clientY - rect.top) * dpr };
    };
    const pdown = (e) => {
      if (stageLocal !== "tearing" || bowsvg.contains(e.target)) return;
      tearing = true; last = localPt(e);
      try { gift.setPointerCapture(e.pointerId); } catch {}
      hole(last.x, last.y); render();
    };
    const pmove = (e) => {
      if (!tearing) return;
      const p = localPt(e), d = Math.hypot(p.x - last.x, p.y - last.y), step = 14 * dpr;
      for (let t = step; t <= d; t += step) hole(last.x + (p.x - last.x) * t / d, last.y + (p.y - last.y) * t / d);
      if (d >= step) {
        last = p; render();
        if (holes % 6 === 0 && cleared() > 0.5) reveal();
      }
    };
    const pup = () => {
      tearing = false;
      if (stageLocal === "tearing" && cleared() > 0.5) reveal();
    };
    gift.addEventListener("pointerdown", pdown);
    gift.addEventListener("pointermove", pmove);
    gift.addEventListener("pointerup", pup);

    const idle = (now) => {
      if (!alive) return;
      if (stageLocal === "wrapped" && !drag && !reduce && P === 0) {
        const t = now / 1000, tug = Math.max(0, Math.sin(t * 2.4));
        drawBow(0.05 * tug, { x: 6 * tug, y: 10 * tug });
      }
      if (stageLocal === "wrapped") requestAnimationFrame(idle);
    };

    // Repaint paper on resize while still wrapped or tearing
    let resizeTimer = null;
    const onResize = () => {
      if (stageLocal !== "wrapped" && stageLocal !== "tearing") return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!alive) return;
        paperReady = false; retryCount = 0;
        setupPaper();
      }, 120);
    };
    window.addEventListener("resize", onResize);

    // Kick off
    if (stageLocal !== "revealed") {
      drawBow(0, pull);
      requestAnimationFrame(() => { setupPaper(); requestAnimationFrame(idle); });
    }
    apiRef.current = { untie, finishPaper, resetGift };

    return () => {
      alive = false;
      cancelAnimationFrame(anim);
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      bowG.removeEventListener("pointerdown", onDown);
      bowG.removeEventListener("pointermove", onMove);
      bowG.removeEventListener("pointerup", release);
      bowG.removeEventListener("pointercancel", release);
      bowG.removeEventListener("keydown", onKey);
      gift.removeEventListener("pointerdown", pdown);
      gift.removeEventListener("pointermove", pmove);
      gift.removeEventListener("pointerup", pup);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, resetKey]);

  const onAssist = () => {
    const a = apiRef.current;
    if (stage === "wrapped" && a.untie) a.untie();
    else if (stage === "tearing" && a.finishPaper) a.finishPaper();
  };
  const onUnwrapAgain = () => {
    const a = apiRef.current;
    if (a.resetGift) a.resetGift();
    setResetKey((k) => k + 1);
  };

  if (!open) return null;
  const m = match, good = m && m.status === "good";
  const firstName = cleanHeading((m?.name || "").split(" ")[0] || (m?.name || ""));
  const showUntie = stage === "wrapped";
  const showTear = stage === "tearing";
  const showAgain = stage === "revealed";

  const goMatchWishlist = (hash = "") => (e) => {
    e.preventDefault();
    if (!groupId) return;
    window.location.assign(`/groups/${groupId}/match-wishlist${hash}`);
  };

  // Inline styles for the critical layout bits. These win against the global
  // .gift rules in App.css that are meant for the home page's ornamental gifts.
  const stageStyle = {
    position: "relative",
    zIndex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "min(100%, 420px)",
    margin: "0 auto",
  };
  // Explicitly reset position properties to defeat the global .hint rule in
  // App.css (position: absolute; bottom: 28px; ...) that is meant for the intro
  // page and otherwise hijacks this hint into the bottom of the stage.
  const hintStyle = {
    position: "static",
    left: "auto",
    right: "auto",
    top: "auto",
    bottom: "auto",
    transform: "none",
    margin: "0 0 84px",
    padding: 0,
    width: "auto",
    maxWidth: "100%",
    textAlign: "center",
    fontStyle: "italic",
    fontSize: "1.15rem",
    lineHeight: 1.4,
    color: "var(--gold-soft, #E8B64C)",
    minHeight: "1.6em",
    fontFamily: "var(--serif, 'Averia Serif', Georgia, serif)",
    whiteSpace: "normal",
    textShadow: "none",
    display: "block",
    flex: "0 0 auto",
    gap: 0,
  };
  const giftStyle = {
    position: "relative",
    width: "min(84vw, 360px)",
    aspectRatio: "1 / 1",
    touchAction: "none",
    display: "block",
    padding: 0,
    border: 0,
    background: "none",
    cursor: "default",
    boxSizing: "border-box",
  };
  const actionsStyle = {
    marginTop: 28,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
    minHeight: 44,
  };

  return (
    <div
      ref={unwrapRef}
      className={`unwrap open gift-stage-${stage}`}
      role="dialog"
      aria-modal="true"
      aria-label="Open your gift"
      tabIndex={-1}
      data-testid="unwrap-dialog"
      data-stage={stage}
    >
      <div className="unwrap-pattern" style={{ backgroundImage: `url('${WRAP_URL}')` }} aria-hidden="true" />
      <div className="unwrap-snow" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              "--s": `${3 + (i % 4)}px`,
              "--d": `${7 + (i % 6)}s`,
              "--l": `${-(i % 9)}s`,
              "--x": `${(i % 5) * 12 - 24}px`,
            }}
          />
        ))}
      </div>
      <button className="close" onClick={onClose} aria-label="Close" data-testid="unwrap-close">
        {"\u2715"}
      </button>

      <div className="unwrap-stage" style={stageStyle}>
        <p className="hint" style={hintStyle} data-testid="unwrap-hint">
          {hint}
        </p>

        <div ref={giftRef} className="gift unwrap-gift" style={giftStyle} data-testid="unwrap-gift">
          <div className="card" data-testid="unwrap-card" aria-hidden={stage !== "revealed"}>
            <SantaMood mood={good ? "good" : "bad"} size={72} className="unwrap-card-santa" testId="unwrap-card-santa" />
            <span className="pre">You{"\u2019"}re Santa for</span>
            <span className="who" data-testid="unwrap-match-name">{cleanHeading(m?.name || "")}</span>
            <span
              className="status"
              data-naughty={good ? "false" : "true"}
              style={{ background: good ? "#1F4A33" : "#C41E3A", color: "#FFFFFF" }}
              data-testid="unwrap-status"
            >
              On the {good ? "Good" : "Bad"} list
            </span>
            {good ? (
              <>
                <p className="reveal-text" data-testid="unwrap-reveal-text">Pick something from their wishlist.</p>
                <div className="reveal-actions" data-testid="unwrap-good-actions">
                  <a href={`/groups/${groupId}/match-wishlist`} className="btn btn-primary" data-testid="unwrap-wishlist-link" onClick={goMatchWishlist()}>See their wishlist</a>
                </div>
              </>
            ) : (
              <>
                <p className="reveal-text" data-testid="unwrap-reveal-text">
                  Santa says anything goes for {firstName} this year. But if you{"\u2019"}re feeling generous, their wishlist is still there.
                </p>
                <div className="reveal-actions" data-testid="unwrap-bad-actions">
                  <a href={`/groups/${groupId}/match-wishlist#ideas`} className="btn btn-primary" data-testid="unwrap-ideas-link" onClick={goMatchWishlist("#ideas")}>Give me gift ideas</a>
                  <a href={`/groups/${groupId}/match-wishlist`} className="btn btn-outline" data-testid="unwrap-peek-wishlist-link" onClick={goMatchWishlist()}>Peek at their wishlist</a>
                </div>
              </>
            )}
          </div>

          <canvas ref={rimRef} className="layer rim" aria-hidden="true" />
          <canvas ref={paperRef} className="layer paper" aria-hidden="true" />
          <div ref={lidRef} className="lid" aria-hidden="true" />
          <div className="rib rib-v-bot" aria-hidden="true" />
          <div className="rib rib-h rib-h-l" aria-hidden="true" />
          <div className="rib rib-h rib-h-r" aria-hidden="true" />
          <div className="rib rib-v-top" aria-hidden="true" />

          {/* Bow SVG — unique gift-prefixed ids so they cannot clash with gradients on the house page */}
          <svg
            ref={bowsvgRef}
            className="bowsvg"
            viewBox="-180 -180 720 720"
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "-50%",
              top: "-50%",
              width: "200%",
              height: "200%",
              overflow: "visible",
              pointerEvents: "none",
              zIndex: 5,
            }}
          >
            <defs>
              <linearGradient id="gift-sat" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f9e4a4" />
                <stop offset=".45" stopColor="#dcae4c" />
                <stop offset="1" stopColor="#9c6e1f" />
              </linearGradient>
              <linearGradient id="gift-sat2" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#b8892c" />
                <stop offset=".5" stopColor="#f5d98a" />
                <stop offset="1" stopColor="#a87a24" />
              </linearGradient>
            </defs>
            <g ref={bowGRef} id="gift-bowG" role="button" tabIndex={0} aria-label="Pull the ribbon to untie it" style={{ pointerEvents: "visiblePainted", cursor: "grab" }}>
              <path ref={tailLRef} id="gift-tailL" fill="none" stroke="url(#gift-sat2)" strokeWidth="19" strokeLinecap="butt" style={{ filter: "drop-shadow(0 0 0.6px #8a611c) drop-shadow(0 0 0.6px #8a611c)" }} />
              <path ref={tailRRef} id="gift-tailR" fill="none" stroke="url(#gift-sat2)" strokeWidth="19" strokeLinecap="butt" style={{ filter: "drop-shadow(0 0 0.6px #8a611c) drop-shadow(0 0 0.6px #8a611c)" }} />
              <path ref={loopLRef} id="gift-loopL" fill="url(#gift-sat)" stroke="#8a611c" strokeWidth="2" />
              <path ref={loopRRef} id="gift-loopR" fill="url(#gift-sat)" stroke="#8a611c" strokeWidth="2" />
              <path ref={shineRef} id="gift-shine" fill="none" stroke="#fff6d2" strokeWidth="3" strokeLinecap="round" opacity=".75" />
              <ellipse ref={knotRef} id="gift-knot" fill="#c9952f" stroke="#8a611c" strokeWidth="2" />
              <circle ref={grabRef} id="gift-grab" r="26" fill="transparent" />
            </g>
            <g id="gift-cue">
              <path ref={cueArrowRef} id="gift-cueArrow" fill="none" stroke="#fbf4ea" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <text
                ref={cueTextRef}
                id="gift-cueText"
                fontFamily="'Averia Serif', Georgia, serif"
                fontStyle="italic"
                fontSize="17"
                fill="#fbf4ea"
              >
                pull
              </text>
            </g>
          </svg>
        </div>

        <div className="actions" style={actionsStyle} data-testid="unwrap-actions">
          {showUntie && <button type="button" className="btn btn-outline-light btn-sm link-btn" onClick={onAssist} data-testid="unwrap-assist">Untie it for me</button>}
          {showTear && <button type="button" className="btn btn-outline-light btn-sm link-btn" onClick={onAssist} data-testid="unwrap-assist">Tear it for me</button>}
          {showAgain && <button type="button" className="btn btn-outline-light btn-sm link-btn" onClick={onUnwrapAgain} data-testid="unwrap-again">Unwrap again</button>}
        </div>
      </div>
    </div>
  );
}
