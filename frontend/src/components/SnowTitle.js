import React, { useEffect, useRef } from "react";

/*
 * Snowy white "Secret Santa" title wrapped in a loop of twinkling C9 bulbs.
 * Canvas drawing lifted verbatim from the uploaded secret-santa-snow-title.html,
 * then adapted for the intro stage: fixed/absolute overlay, cap at 260 drizzle +
 * 70 ambient flakes (40 on phones), pause while the tab is hidden, stop & tear
 * down cleanly once the user presses Enter or Skip intro.
 */
export default function SnowTitle({ visible = true, running = true, text = "Secret Santa" }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const stateRef = useRef(null);
  const runningRef = useRef(running);
  runningRef.current = running;

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return undefined;
    const ctx = cv.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const TEXT = text;
    const COLORS = [
      [255, 60, 60],
      [255, 196, 70],
      [255, 244, 214],
      [70, 200, 110],
      [90, 150, 255],
      [255, 120, 180],
    ];
    const s = { W: 0, H: 0, dpr: 1, fs: 0, tx: 0, ty: 0, tw: 0, th: 0, mask: null, edgesBottom: [], caps: [], wire: [], bulbs: [], textLayer: null, flakes: [], ambient: [], tabHidden: false };
    stateRef.current = s;

    function ambientCap() {
      return window.innerWidth < 700 ? 40 : 70;
    }

    function layout() {
      s.dpr = Math.min(2, window.devicePixelRatio || 1);
      s.W = window.innerWidth;
      s.H = window.innerHeight;
      cv.width = Math.round(s.W * s.dpr);
      cv.height = Math.round(s.H * s.dpr);
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      s.fs = Math.min(s.H * 0.24, 200);
      ctx.font = s.fs + 'px "Christmas Twinkle", Georgia, serif';
      let m = ctx.measureText(TEXT);
      if (m.width > s.W * 0.84) {
        s.fs *= (s.W * 0.84) / m.width;
        ctx.font = s.fs + 'px "Christmas Twinkle", Georgia, serif';
        m = ctx.measureText(TEXT);
      }
      s.tw = m.width;
      s.th = s.fs * 0.62;
      s.tx = (s.W - s.tw) / 2;
      s.ty = s.H * 0.47;
      buildText();
      buildLights();
      seedAmbient();
    }

    function buildText() {
      const c = document.createElement("canvas");
      c.width = Math.round(s.W * s.dpr);
      c.height = Math.round(s.H * s.dpr);
      const g = c.getContext("2d");
      g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      g.font = ctx.font;
      g.textBaseline = "alphabetic";
      const mc = document.createElement("canvas");
      mc.width = c.width;
      mc.height = c.height;
      const mg = mc.getContext("2d");
      mg.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
      mg.font = ctx.font;
      mg.fillStyle = "#fff";
      mg.fillText(TEXT, s.tx, s.ty);
      s.mask = mc;
      g.save();
      g.shadowColor = "rgba(0,0,0,0.55)";
      g.shadowBlur = s.fs * 0.16;
      g.shadowOffsetY = s.fs * 0.03;
      g.fillStyle = "rgba(0,0,0,0.35)";
      g.fillText(TEXT, s.tx, s.ty);
      g.restore();
      g.fillStyle = "#b9c7d8";
      g.fillText(TEXT, s.tx + s.fs * 0.012, s.ty + s.fs * 0.022);
      const grad = g.createLinearGradient(0, s.ty - s.fs * 0.7, 0, s.ty + s.fs * 0.25);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.55, "#fbfdff");
      grad.addColorStop(1, "#e3ecf7");
      g.save();
      g.shadowColor = "rgba(255,255,255,0.7)";
      g.shadowBlur = s.fs * 0.1;
      g.fillStyle = grad;
      g.fillText(TEXT, s.tx, s.ty);
      g.restore();
      const tex = document.createElement("canvas");
      tex.width = c.width;
      tex.height = c.height;
      const tg = tex.getContext("2d");
      tg.drawImage(mc, 0, 0);
      tg.globalCompositeOperation = "source-in";
      const img = tg.createImageData(tex.width, tex.height);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random();
        if (v > 0.82) { d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = 120; }
        else if (v < 0.06) { d[i] = 196; d[i + 1] = 210; d[i + 2] = 228; d[i + 3] = 70; }
      }
      const noise = document.createElement("canvas");
      noise.width = tex.width;
      noise.height = tex.height;
      noise.getContext("2d").putImageData(img, 0, 0);
      tg.drawImage(noise, 0, 0);
      g.drawImage(tex, 0, 0);
      const md = mg.getImageData(0, 0, mc.width, mc.height).data;
      const step = Math.max(2, Math.round(s.dpr * 2));
      s.edgesBottom = [];
      s.caps = [];
      const x0 = Math.max(0, Math.floor((s.tx - 10) * s.dpr));
      const x1 = Math.min(mc.width - 1, Math.ceil((s.tx + s.tw + 10) * s.dpr));
      const y0 = Math.max(1, Math.floor((s.ty - s.fs) * s.dpr));
      const y1 = Math.min(mc.height - 2, Math.ceil((s.ty + s.fs * 0.45) * s.dpr));
      const A = (x, y) => md[(y * mc.width + x) * 4 + 3];
      for (let x = x0; x < x1; x += step) {
        for (let y = y0; y < y1; y++) {
          const a = A(x, y);
          if (a > 140 && A(x, y + 1) < 30) s.edgesBottom.push([x / s.dpr, y / s.dpr]);
          if (a > 140 && A(x, y - 1) < 30 && A(x, y - 3) < 10) s.caps.push([x / s.dpr, y / s.dpr]);
        }
      }
      g.fillStyle = "#ffffff";
      for (const [x, y] of s.caps) {
        if (Math.random() < 0.55) {
          g.beginPath();
          g.ellipse(x, y - s.fs * 0.006, s.fs * (0.012 + Math.random() * 0.014), s.fs * (0.008 + Math.random() * 0.008), 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      s.textLayer = c;
    }

    function buildLights() {
      s.wire = [];
      s.bulbs = [];
      const L = s.tx - s.fs * 0.35;
      const R = s.tx + s.tw + s.fs * 0.35;
      const mid = s.ty - s.fs * 0.28;
      const amp = s.fs * 0.48;
      const loops = 2.15;
      for (let i = 0; i <= 400; i++) {
        const t = i / 400;
        const x = L + (R - L) * t;
        const ph = Math.PI * 2 * loops * t + 0.6;
        const y = mid + amp * Math.sin(ph) + s.fs * 0.06 * Math.sin(ph * 3.1);
        s.wire.push({ x, y, front: Math.cos(ph) < 0 });
      }
      let acc = 0;
      let k = 0;
      const gap = s.fs * 0.33;
      for (let i = 1; i < s.wire.length; i++) {
        acc += Math.hypot(s.wire[i].x - s.wire[i - 1].x, s.wire[i].y - s.wire[i - 1].y);
        if (acc >= gap) {
          acc = 0;
          const p = s.wire[i];
          const q = s.wire[i - 1];
          const ang = Math.atan2(p.y - q.y, p.x - q.x);
          s.bulbs.push({
            x: p.x,
            y: p.y,
            a: ang + Math.PI / 2 + (Math.random() - 0.5) * 0.5 + (k % 2 ? 0.25 : -0.25),
            col: COLORS[k % COLORS.length],
            ph: Math.random() * 7,
            sp: 1.2 + Math.random() * 1.8,
            front: p.front,
          });
          k++;
        }
      }
    }

    function drawWire(front) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const pass of [[s.fs * 0.02, "#0f2a17"], [s.fs * 0.009, "#2c5a35"]]) {
        ctx.lineWidth = pass[0];
        ctx.strokeStyle = pass[1];
        let open = false;
        ctx.beginPath();
        for (const p of s.wire) {
          if (p.front === front) { open ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); open = true; }
          else open = false;
        }
        ctx.stroke();
      }
    }

    function drawBulb(b, t, glowPass) {
      const sc = s.fs / 150;
      const on = reduce ? 0.95 : 0.72 + 0.28 * Math.sin(t * b.sp + b.ph) + (Math.sin(t * 0.7 + b.ph * 3) > 0.985 ? 0.4 : 0);
      const [r, g, bl] = b.col;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a);
      if (glowPass) {
        ctx.globalCompositeOperation = "lighter";
        const gr = ctx.createRadialGradient(0, 22 * sc, 0, 0, 22 * sc, 46 * sc);
        gr.addColorStop(0, `rgba(${r},${g},${bl},${0.55 * on})`);
        gr.addColorStop(1, `rgba(${r},${g},${bl},0)`);
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 22 * sc, 46 * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }
      const sg = ctx.createLinearGradient(-5 * sc, 0, 5 * sc, 0);
      sg.addColorStop(0, "#0c2413");
      sg.addColorStop(0.5, "#3f7a4b");
      sg.addColorStop(1, "#0c2413");
      ctx.fillStyle = sg;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-5 * sc, -2 * sc, 10 * sc, 11 * sc, 2.5 * sc);
      else ctx.rect(-5 * sc, -2 * sc, 10 * sc, 11 * sc);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(-3.5 * sc, 1 * sc, 1.4 * sc, 7 * sc);
      ctx.beginPath();
      ctx.moveTo(-5 * sc, 9 * sc);
      ctx.bezierCurveTo(-12 * sc, 16 * sc, -11 * sc, 30 * sc, 0, 38 * sc);
      ctx.bezierCurveTo(11 * sc, 30 * sc, 12 * sc, 16 * sc, 5 * sc, 9 * sc);
      ctx.closePath();
      const LC = (v) => Math.min(255, Math.round(v + (255 - v) * 0.75 * on));
      const bg = ctx.createRadialGradient(-2 * sc, 22 * sc, 1 * sc, 0, 24 * sc, 16 * sc);
      bg.addColorStop(0, `rgb(${LC(r)},${LC(g)},${LC(bl)})`);
      bg.addColorStop(0.45, `rgb(${r},${g},${bl})`);
      bg.addColorStop(1, `rgb(${(r * 0.45) | 0},${(g * 0.45) | 0},${(bl * 0.45) | 0})`);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.globalCompositeOperation = "lighter";
      const fg = ctx.createRadialGradient(0, 21 * sc, 0, 0, 21 * sc, 7 * sc);
      fg.addColorStop(0, `rgba(255,255,240,${0.85 * on})`);
      fg.addColorStop(1, "rgba(255,255,240,0)");
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(0, 21 * sc, 7 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.beginPath();
      ctx.ellipse(-4 * sc, 19 * sc, 1.6 * sc, 6 * sc, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function seedAmbient() {
      s.ambient.length = 0;
      const cap = ambientCap();
      for (let i = 0; i < cap; i++) s.ambient.push({ x: Math.random() * s.W, y: Math.random() * s.H, r: 0.6 + Math.random() * 1.8, v: 0.25 + Math.random() * 0.6, ph: Math.random() * 7 });
    }

    function spawn(n) {
      for (let i = 0; i < n && s.edgesBottom.length; i++) {
        const [x, y] = s.edgesBottom[(Math.random() * s.edgesBottom.length) | 0];
        s.flakes.push({ x, y: y + 1, vx: (Math.random() - 0.5) * 0.15, vy: 0.05 + Math.random() * 0.2, r: (0.7 + Math.random() * 1.7) * Math.max(0.8, s.fs / 150), a: 1, ph: Math.random() * 7, life: 0 });
      }
    }

    function drawSnow(t) {
      ctx.fillStyle = "#fff";
      for (const f of s.ambient) {
        if (!reduce) {
          f.y += f.v;
          f.x += Math.sin(t * 0.8 + f.ph) * 0.2;
          if (f.y > s.H + 4) { f.y = -4; f.x = Math.random() * s.W; }
        }
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = s.flakes.length - 1; i >= 0; i--) {
        const f = s.flakes[i];
        f.life++;
        f.vy = Math.min(1.6, f.vy + 0.012);
        f.y += f.vy;
        f.x += f.vx + Math.sin(t * 1.4 + f.ph) * 0.25;
        const fall = (f.y - s.ty) / (s.H - s.ty);
        f.a = Math.max(0, 1 - Math.max(0, fall - 0.35) * 1.6);
        if (f.a <= 0 || f.y > s.H + 5) { s.flakes.splice(i, 1); continue; }
        ctx.globalAlpha = f.a * (f.life < 10 ? f.life / 10 : 1);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function frame(now) {
      if (!stateRef.current) return;
      const t = now / 1000;
      ctx.clearRect(0, 0, s.W, s.H);
      drawWire(false);
      for (const b of s.bulbs) if (!b.front) drawBulb(b, t, false);
      for (const b of s.bulbs) if (!b.front) drawBulb(b, t, true);
      if (s.textLayer) ctx.drawImage(s.textLayer, 0, 0, s.W, s.H);
      drawWire(true);
      for (const b of s.bulbs) if (b.front) drawBulb(b, t, false);
      for (const b of s.bulbs) if (b.front) drawBulb(b, t, true);
      if (!reduce) spawn(s.flakes.length < 260 ? 2 : 0);
      drawSnow(t);
      if (!reduce && runningRef.current && !s.tabHidden) {
        rafRef.current = requestAnimationFrame(frame);
      }
    }

    const start = () => {
      layout();
      rafRef.current = requestAnimationFrame(frame);
    };
    if (document.fonts && document.fonts.load) {
      document.fonts.load('100px "Christmas Twinkle"').then(start, start);
    } else {
      start();
    }

    let rt;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        layout();
        // Reduced-motion: a single still frame; animated case has a loop that will pick up the new layout.
        if (reduce) requestAnimationFrame(frame);
      }, 150);
    };
    window.addEventListener("resize", onResize);

    const onVis = () => {
      s.tabHidden = document.hidden;
      if (!document.hidden && !reduce && runningRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(rt);
      stateRef.current = null;
    };
  }, [text]);

  // When parent flips `running` off (user pressed Enter / Skip intro), stop the loop.
  useEffect(() => {
    if (!running) cancelAnimationFrame(rafRef.current);
    else if (stateRef.current && !document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // resume
      const tick = (now) => {
        // nothing; just kick the loop which checks runningRef each frame.
      };
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [running]);

  return (
    <canvas
      ref={canvasRef}
      className={`snow-title-canvas${visible ? " show" : ""}`}
      aria-hidden="true"
      data-testid="snow-title-canvas"
    />
  );
}
