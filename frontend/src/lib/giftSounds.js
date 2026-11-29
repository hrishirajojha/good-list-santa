/*
 * Soft unwrap sounds for the standalone /gift.html shown in the draw-page iframe.
 * gift.html is never edited: we attach listeners to its document from the parent
 * (same origin) and synthesise every sound with Web Audio, so there are no files.
 *
 *  - Ribbon rustle: short, airy noise bursts while the bow is being dragged.
 *  - Untie swoosh: one rising rustle when the ribbon comes loose (#gift gets "untied").
 *  - Paper tear:   crackly bursts while dragging across the paper, and a ~1 s
 *                  run of tears when "Tear it for me" is pressed.
 *
 * The AudioContext is created inside the iframe on the first tap/click there, so
 * browsers' autoplay rules are respected. Everything plays at a low volume.
 */

const MASTER = 0.55;

export function attachGiftSounds(iframe) {
  const win = iframe && iframe.contentWindow;
  const doc = iframe && iframe.contentDocument;
  if (!win || !doc) return () => {};
  const gift = doc.getElementById("gift");
  const bow = doc.getElementById("bowG");
  if (!gift || !bow) {
    // eslint-disable-next-line no-console
    console.error("[giftSounds] #gift or #bowG not found in gift.html");
    return () => {};
  }

  const log = (win.__giftSoundLog = win.__giftSoundLog || []);
  let ctx = null, master = null, noise = null;

  const ensureCtx = () => {
    if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
    const AC = win.AudioContext || win.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
      const len = ctx.sampleRate; // 1 s of white noise, reused by every sound
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch { ctx = null; }
    return ctx;
  };

  // One filtered noise burst. shape(gainParam, t0, dur) draws the envelope.
  const burst = ({ type, freq, q, dur, gain, sweepTo, shape }) => {
    if (!ctx || ctx.state !== "running") return false;
    const t0 = ctx.currentTime + 0.005;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    shape(g.gain, t0, dur, gain);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random() * 0.8, dur + 0.05);
    return true;
  };
  const softEnv = (p, t0, dur, peak) => {
    p.exponentialRampToValueAtTime(peak, t0 + dur * 0.25);
    p.exponentialRampToValueAtTime(0.0001, t0 + dur);
  };
  const crackleEnv = (p, t0, dur, peak) => {
    // a few uneven spikes make it sound like paper fibres giving way
    const n = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = t0 + (dur * i) / n;
      p.setValueAtTime(peak * (0.4 + Math.random() * 0.6), t);
      p.exponentialRampToValueAtTime(peak * 0.08, t + (dur / n) * 0.8);
    }
    p.exponentialRampToValueAtTime(0.0001, t0 + dur);
  };

  const rustle = (k = 1) => {
    if (burst({ type: "bandpass", freq: 2200 + Math.random() * 2200, q: 0.9, dur: 0.07 + Math.random() * 0.05, gain: 0.05 + 0.07 * k, shape: softEnv })) log.push("rustle");
  };
  const swoosh = () => {
    if (burst({ type: "bandpass", freq: 700, sweepTo: 3600, q: 0.7, dur: 0.42, gain: 0.16, shape: softEnv })) log.push("untie");
  };
  const tear = (k = 1) => {
    if (burst({ type: "highpass", freq: 1400 + Math.random() * 1600, q: 0.6, dur: 0.05 + Math.random() * 0.05, gain: 0.09 + 0.08 * k, shape: crackleEnv })) log.push("tear");
  };
  const autoTear = () => {
    for (let i = 0; i < 12; i++) win.setTimeout(() => tear(0.6 + Math.random() * 0.5), i * 80 + Math.random() * 30);
    log.push("auto-tear");
  };

  const isTearing = () => gift.classList.contains("untied") && !gift.classList.contains("done");
  const isWrapped = () => !gift.classList.contains("untied") && !gift.classList.contains("done");

  // --- input tracking -------------------------------------------------------
  let draggingBow = false, tearingDown = false, last = null, lastSound = 0;

  const onDownCapture = (e) => {
    ensureCtx();
    if (bow.contains(e.target) && isWrapped()) { draggingBow = true; last = { x: e.clientX, y: e.clientY }; rustle(0.6); }
    else if (gift.contains(e.target) && isTearing()) { tearingDown = true; last = { x: e.clientX, y: e.clientY }; tear(1); }
  };
  const onMove = (e) => {
    if (!draggingBow && !tearingDown) return;
    const now = win.performance.now();
    const dist = last ? Math.hypot(e.clientX - last.x, e.clientY - last.y) : 0;
    const gap = draggingBow ? 70 : 45;
    if (now - lastSound < gap || dist < 4) return;
    const k = Math.min(1, dist / 40);
    if (draggingBow && isWrapped()) rustle(k);
    else if (tearingDown && isTearing()) tear(k);
    lastSound = now; last = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => { draggingBow = false; tearingDown = false; last = null; };
  const onClickCapture = (e) => {
    ensureCtx();
    const assist = e.target && e.target.closest && e.target.closest("#assist");
    if (assist && isTearing()) autoTear(); // "Tear it for me"; untie is caught below
  };

  // The ribbon coming loose (by drag or "Untie it for me") adds "untied" to #gift.
  let wasUntied = gift.classList.contains("untied");
  const mo = new win.MutationObserver(() => {
    const u = gift.classList.contains("untied");
    if (u && !wasUntied) swoosh();
    wasUntied = u;
  });
  mo.observe(gift, { attributes: true, attributeFilter: ["class"] });

  doc.addEventListener("pointerdown", onDownCapture, true);
  doc.addEventListener("pointermove", onMove, true);
  doc.addEventListener("pointerup", onUp, true);
  doc.addEventListener("pointercancel", onUp, true);
  doc.addEventListener("click", onClickCapture, true);
  doc.addEventListener("keydown", () => ensureCtx(), true);

  return () => {
    mo.disconnect();
    doc.removeEventListener("pointerdown", onDownCapture, true);
    doc.removeEventListener("pointermove", onMove, true);
    doc.removeEventListener("pointerup", onUp, true);
    doc.removeEventListener("pointercancel", onUp, true);
    doc.removeEventListener("click", onClickCapture, true);
    if (ctx) ctx.close().catch(() => {});
  };
}
