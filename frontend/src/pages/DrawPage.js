import React, { useEffect, useRef, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { createPortal } from "react-dom";
import { attachGiftSounds } from "@/lib/giftSounds";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { Spinner } from "@/components/Decor";
import buildScene from "@/lib/house/buildScene";
import { useAuth } from "@/context/AuthContext";
import { cleanHeading } from "@/lib/text";
import { daysUntil } from "@/lib/format";

const NS = "http://www.w3.org/2000/svg";

export default function DrawPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState(null);
  const [unwrapOpen, setUnwrapOpen] = useState(false);
  const [showChips, setShowChips] = useState(false);
  const [alreadyOpened, setAlreadyOpened] = useState(false);
  const houseRef = useRef(null);
  const closeUnwrapRef = useRef(() => {});
  const giftSoundsOffRef = useRef(null);
  const runIdRef = useRef(0);
  const flightIdRef = useRef(0);
  const landscapeRef = useRef(null);
  const playSparkRef = useRef(() => {});
  const resizeTimerRef = useRef(null);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    Promise.all([api.get(`/groups/${id}/my-match`), api.get(`/groups/${id}`)])
      .then(([a, b]) => { setData(a.data); setGroup(b.data.group); setMembers(b.data.members || []); })
      .catch((e) => toast.error(errMsg(e)));
  }, [id]);

  // Badge status comes from the SAME source as Santa's list (/santas-list), falling back to the
  // backend's list_status (computed with the same logic). Never defaults to Good list.
  const [listStatus, setListStatus] = useState(null);
  const giftFrameRef = useRef(null);
  // The gift frame stays invisible until onLoad has installed the badge guard + text, so the
  // file's built-in "On the Good list" can never flash (already-opened gifts reveal instantly).
  const [frameReady, setFrameReady] = useState(false);
  useEffect(() => {
    if (!data?.match) return;
    const fallback = ["quizmaster", "good", "bad", "pending"].includes(data.match.list_status) ? data.match.list_status : "pending";
    const rid = data.match.id;
    api.get(`/groups/${id}/santas-list`)
      .then((r) => {
        const sl = r.data || {};
        const has = (k) => Array.isArray(sl[k]) && sl[k].some((m) => m && m.id === rid);
        setListStatus(rid ? (has("quizmaster") ? "quizmaster" : has("good") ? "good" : has("bad") ? "bad" : has("pending") ? "pending" : fallback) : fallback);
      })
      .catch(() => setListStatus(fallback));
  }, [data, id]);

  // Write the badge into the gift iframe; re-assert if gift.html resets it (it defaults to "On the Good list").
  const applyBadge = (frame, ls) => {
    try {
      const doc = frame && frame.contentDocument;
      const el = doc && doc.getElementById("status");
      if (!el || !ls) return;
      const text = ls === "quizmaster" ? "Quizmaster" : ls === "good" ? "On the Good list" : ls === "bad" ? "On the Bad list" : "Not judged yet";
      const set = () => {
        if (el.textContent !== text) el.textContent = text;
        el.classList.toggle("bad", ls === "bad");
        el.setAttribute("data-ss-status", ls);
        el.classList.add("ss-ready");
      };
      set();
      if (!el.__ssObs) {
        el.__ssObs = new MutationObserver(() => { const cur = el.getAttribute("data-ss-status"); if (cur && el.textContent !== el.__ssText) set(); });
      }
      el.__ssText = text;
      el.__ssObs.disconnect();
      el.__ssObs.observe(el, { childList: true, characterData: true, subtree: true });
    } catch { /* cross-document access failed; badge stays hidden rather than wrong */ }
  };
  useEffect(() => { if (unwrapOpen && listStatus) applyBadge(giftFrameRef.current, listStatus); }, [listStatus, unwrapOpen]);
  useEffect(() => { if (!unwrapOpen) setFrameReady(false); }, [unwrapOpen]);

  // Opened state lives in the database (match.opened); refresh it whenever the match loads.
  useEffect(() => { if (data?.match) setAlreadyOpened(!!data.match.opened); }, [data]);

  // Messages from /gift.html inside the overlay iframe.
  useEffect(() => {
    if (!unwrapOpen) return;
    const onMsg = (e) => {
      if (e.origin !== window.location.origin) return;
      const t = e.data && e.data.type;
      if (t === "gift-opened") {
        setAlreadyOpened(true);
        api.post(`/groups/${id}/gift-opened`).catch(() => {});
      } else if (t === "gift-close") {
        closeUnwrapRef.current();
      }
    };
    const onKey = (e) => { if (e.key === "Escape") closeUnwrapRef.current(); };
    window.addEventListener("message", onMsg);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("message", onMsg); window.removeEventListener("keydown", onKey); };
  }, [unwrapOpen, id]);

  const g = group || data?.group;
  const myIndex = (members || []).findIndex((m) => m.id === user?.id || m.user_id === user?.id);
  const mates = (members || []).map((m) => ({ name: (m.name || "").split(" ")[0] || m.name || "", joined: m.joined !== false }));

  const openUnwrap = useCallback((win) => {
    const hr = houseRef.current.getBoundingClientRect(), wr = win.getBoundingClientRect();
    houseRef.current.style.transformOrigin = ((wr.left + wr.width / 2 - hr.left) / hr.width * 100) + "% " + ((wr.top + wr.height / 2 - hr.top) / hr.height * 100) + "%";
    if (!reduce) { houseRef.current.style.transform = "scale(3.2)"; houseRef.current.classList.add("zoom"); }
    setTimeout(() => setUnwrapOpen(true), reduce ? 0 : 700);
  }, [reduce]);

  const isWide = () => {
    const r = houseRef.current.getBoundingClientRect();
    return r.width / Math.max(1, r.height) >= 1.05;
  };

  const buildAndWire = useCallback((fly) => {
    if (!houseRef.current || !mates.length || !g) return;
    const landscape = isWide();
    landscapeRef.current = landscape;
    houseRef.current.innerHTML = buildScene(mates, Math.max(0, myIndex), g.name || "Our team", { landscape });
    const svg = houseRef.current.querySelector("svg");
    if (!svg) return;
    let LO = null;
    try { LO = JSON.parse(svg.dataset.layout); } catch { LO = null; }
    if (!LO) return;
    // Phones: if name plates (16 SVG units) render under 11px on screen, show a chip row too.
    try { const sc = svg.getBoundingClientRect().width / LO.W; setShowChips(16 * sc < 11); } catch { setShowChips(false); }
    // Tap behaviour: own window opens gift, others toast
    svg.querySelectorAll(".win").forEach((win) => {
      const i = +win.dataset.i;
      const m = mates[i];
      const act = () => {
        if (i === myIndex) {
          if (!data?.drawn || !data?.match) { toast.message("The draw hasn’t happened yet. Check back soon."); return; }
          openUnwrap(win);
        } else if (!m.joined) toast.message(`${m.name} hasn’t moved in yet.`);
        else toast.message(`That’s ${m.name}’s window. Follow the spark to yours.`);
      };
      win.addEventListener("click", act);
      win.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
    });
    const id2 = ++runIdRef.current;

    // Falling snow
    const flakes = Array.from({ length: Math.round(LO.W / 9) }, (_, i) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", (0.8 + ((i * 37) % 10) / 6).toFixed(2));
      c.setAttribute("fill", "#fff");
      c.setAttribute("opacity", (0.45 + ((i * 13) % 10) / 20).toFixed(2));
      svg.querySelector("#flakes").append(c);
      return { c, x: (i * 97) % LO.W, y0: (i * 151) % LO.H, v: 18 + ((i * 29) % 30), ph: i };
    });
    const snow = (now) => {
      if (id2 !== runIdRef.current) return;
      const T = now / 1000;
      for (const f of flakes) { f.c.setAttribute("cx", (f.x + 10 * Math.sin(T * 0.8 + f.ph)).toFixed(1)); f.c.setAttribute("cy", ((f.y0 + T * f.v) % LO.H).toFixed(1)); }
      if (!reduce) requestAnimationFrame(snow);
    };
    requestAnimationFrame(snow);

    // Spark path from the layout
    const mineWin = svg.querySelector(".win.mine");
    if (!mineWin || !data?.drawn) { playSparkRef.current = () => {}; return; }
    const halo = mineWin.querySelector(".halo");
    const target = { x: +halo.getAttribute("cx"), y: +halo.getAttribute("cy") };
    const lights = [...svg.querySelectorAll(".shade, .bl, .sp, .lt")].map((n) => ({ n, x: +n.dataset.x, y: +n.dataset.y }));
    const layer = svg.querySelector("#sparkles");
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); layer.append(e); return e; };
    const TRAIL = 40;
    const trail = Array.from({ length: TRAIL }, (_, i) => mk("circle", { r: 0, fill: i < 8 ? "#fff8e0" : "#ffd36b" }));
    const glit = Array.from({ length: 150 }, () => ({ c: mk("circle", { r: 0, fill: "#ffe7a8" }), life: 0 }));
    const core = mk("g", { opacity: 0 });
    core.innerHTML = '<circle r="44" fill="url(#sparkGlow)"/><path d="M-30 0H30M0 -30V30" stroke="#fffbe8" stroke-width="1.6" stroke-linecap="round" opacity=".9"/><path d="M-14 -14L14 14M14 -14L-14 14" stroke="#fffbe8" stroke-width="1" opacity=".6"/><circle r="5.5" fill="#fff"/>';
    const { W, CX, X0, X1, cols, rows, lampL, lampR, lampY, groundWinY, streetY, shop, treeL, treeR } = LO;
    const WP = [[W + 90, -90], [treeR + 20, 110], [treeR - 40, 380], [treeR + 40, streetY - 300], [treeR + 30, streetY - 120], [treeR - 40, streetY + 10], [lampR, lampY], [X1 - 20, streetY],
      [CX + 150, streetY + 20], [CX - 150, streetY + 20], [X0 + 20, streetY], [treeL + 40, streetY + 10], [treeL - 30, streetY - 120], [treeL + 20, streetY - 280], [lampL, lampY], [X0 - 30, groundWinY + 30]];
    [...shop, CX].sort((p, q) => p - q).forEach((x) => WP.push([x, groundWinY - (x === CX ? 30 : 0)]));
    let right = true;
    for (let r = rows.length - 1; r >= 0; r--) {
      WP.push([right ? X1 + 50 : X0 - 50, rows[r] + 40]);
      (right ? [...cols].reverse() : cols).forEach((x) => WP.push([x, rows[r]]));
      right = !right;
    }
    WP.push([right ? X1 - 60 : X0 + 60, 300], [CX + (right ? 150 : -150), 240], [CX, 190], [CX + (right ? -150 : 150), 240], [right ? X0 + 60 : X1 - 60, 300], [CX + (right ? -60 : 60), 330], [target.x, target.y]);
    const path = [];
    for (let i = 0; i < WP.length - 1; i++) {
      const p0 = WP[Math.max(0, i - 1)], p1 = WP[i], p2 = WP[i + 1], p3 = WP[Math.min(WP.length - 1, i + 2)];
      for (let k = 0; k < 24; k++) {
        const t = k / 24, t2 = t * t, t3 = t2 * t;
        path.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    path.push([target.x, target.y]);
    const cum = [0]; for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
    const total = cum[cum.length - 1];
    const at = (d) => { let lo = 0, hi = cum.length - 1; while (lo < hi - 1) { const m = (lo + hi) >> 1; cum[m] < d ? (lo = m) : (hi = m); } const f = (d - cum[lo]) / ((cum[hi] - cum[lo]) || 1); return [path[lo][0] + (path[hi][0] - path[lo][0]) * f, path[lo][1] + (path[hi][1] - path[lo][1]) * f]; };
    const FLY = Math.min(11, 6 + total / 2200), hist = [];
    let t0 = null, phase = "fly";
    const lightNear = (x, y, r) => { for (const Lt of lights) if (!Lt.n.classList.contains("on") && Math.hypot(Lt.x - x, Lt.y - y) < r) Lt.n.classList.add("on"); };
    const lightRest = () => { for (const Lt of lights) if (!Lt.n.classList.contains("on")) setTimeout(() => Lt.n.classList.add("on"), Math.random() * 1400); };
    const spawn = (x, y, k) => { for (let q = 0; q < k; q++) { const g2 = glit.find((z) => z.life <= 0); if (!g2) return; g2.x = x + (Math.random() - 0.5) * 8; g2.y = y + (Math.random() - 0.5) * 8; g2.vx = (Math.random() - 0.5) * 1.2; g2.vy = (Math.random() - 0.6) * 1.0; g2.life = g2.max = 50 + Math.random() * 50; g2.r = 0.8 + Math.random() * 1.8; } };
    const frame = (now, fid) => {
      if (id2 !== runIdRef.current || fid !== flightIdRef.current) return;
      if (t0 === null) t0 = now;
      const T = (now - t0) / 1000;
      let x, y, scale = 1;
      if (phase === "fly") {
        const u = Math.min(1, T / FLY), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        [x, y] = at(e * total);
        core.setAttribute("opacity", Math.min(1, T * 2).toFixed(2));
        lightNear(x, y, 80); spawn(x, y, 3);
        if (u >= 1) { phase = "settle"; t0 = now; mineWin.classList.add("arrived"); lightRest(); }
      } else {
        const a = T * 1.3; x = target.x + Math.cos(a) * 58; y = target.y + Math.sin(a) * 68;
        scale = Math.max(0.5, 1 - T * 0.5); spawn(x, y, 1); core.setAttribute("opacity", 1);
      }
      core.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + (scale * (0.9 + 0.1 * Math.sin(now / 90))).toFixed(3) + ") rotate(" + ((now / 20) % 360).toFixed(1) + ")");
      hist.unshift([x, y]); if (hist.length > TRAIL) hist.pop();
      const tl = phase === "fly" ? TRAIL : 16;
      trail.forEach((c, i) => {
        const h = hist[i];
        if (!h || i >= tl) { c.setAttribute("r", 0); return; }
        const f = 1 - i / tl;
        c.setAttribute("cx", h[0].toFixed(1)); c.setAttribute("cy", h[1].toFixed(1));
        c.setAttribute("r", ((phase === "fly" ? 6.5 : 3.4) * f * scale + 0.4).toFixed(2));
        c.setAttribute("opacity", (0.75 * f).toFixed(2));
      });
      for (const g2 of glit) {
        if (g2.life <= 0) { g2.c.setAttribute("r", 0); continue; }
        g2.life--; g2.vy += 0.02; g2.x += g2.vx; g2.y += g2.vy;
        g2.c.setAttribute("cx", g2.x.toFixed(1)); g2.c.setAttribute("cy", g2.y.toFixed(1)); g2.c.setAttribute("r", g2.r.toFixed(2));
        g2.c.setAttribute("opacity", ((g2.life / g2.max) * (0.55 + 0.45 * Math.sin(now / 60 + g2.max))).toFixed(2));
      }
      requestAnimationFrame((nn) => frame(nn, fid));
    };
    playSparkRef.current = (doFly) => {
      const fid = ++flightIdRef.current;
      for (const Lt of lights) Lt.n.classList.remove("on");
      mineWin.classList.remove("arrived"); hist.length = 0; glit.forEach((gl) => (gl.life = 0));
      if (reduce) { for (const Lt of lights) Lt.n.classList.add("on"); mineWin.classList.add("arrived"); core.setAttribute("opacity", 0); return; }
      t0 = null;
      if (doFly === false) { for (const Lt of lights) Lt.n.classList.add("on"); mineWin.classList.add("arrived"); phase = "settle"; requestAnimationFrame((nn) => frame(nn, fid)); return; }
      phase = "fly";
      setTimeout(() => requestAnimationFrame((nn) => frame(nn, fid)), 600);
    };
    playSparkRef.current(fly);
  }, [mates, g, myIndex, data?.drawn, data?.match, reduce, openUnwrap]);

  useEffect(() => {
    document.documentElement.classList.add("house-no-scroll");
    return () => { document.documentElement.classList.remove("house-no-scroll"); };
  }, []);

  useEffect(() => {
    if (!houseRef.current || !mates.length || !g) return;
    buildAndWire(true);
    const onResize = () => {
      clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(() => {
        if (!houseRef.current) return;
        const now = houseRef.current.getBoundingClientRect();
        const nowWide = now.width / Math.max(1, now.height) >= 1.05;
        if (nowWide !== landscapeRef.current && !unwrapOpen) buildAndWire(false);
      }, 250);
    };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); clearTimeout(resizeTimerRef.current); };
  }, [buildAndWire, unwrapOpen, mates.length, g]);

  const closeUnwrap = () => { if (giftSoundsOffRef.current) { giftSoundsOffRef.current(); giftSoundsOffRef.current = null; } setUnwrapOpen(false); if (houseRef.current) { houseRef.current.style.transform = ""; houseRef.current.classList.remove("zoom"); } };
  closeUnwrapRef.current = closeUnwrap;

  if (!data || !g) return <div className="photo-bg photo-golden page"><Spinner label="Lighting the windows…" /></div>;

  return (
    <div className="photo-bg photo-golden page house-page" data-testid="draw-page">
      <div className="house-stage">
        <header className="house-float">
          <h1 className="house-title" data-testid="draw-title">{cleanHeading(g.name) + "\u2019s"} house</h1>
          <p className="house-sub">A window for each of you. Follow the spark to yours.</p>
          <button type="button" className="house-watch-again" onClick={() => playSparkRef.current && playSparkRef.current(true)} data-testid="house-watch-spark-again">Watch again</button>
        </header>
        <div ref={houseRef} className="house" id="house" aria-label={`${g.name} house`} />
        {showChips && (
          <div className="house-chips" role="list" aria-label="Housemates" data-testid="house-name-chips">
            {mates.map((m, i) => (
              <button
                key={i}
                type="button"
                role="listitem"
                className={`house-chip${i === myIndex ? " mine" : ""}`}
                onClick={() => { const w = houseRef.current && houseRef.current.querySelector(`.win[data-i="${i}"]`); if (w) w.dispatchEvent(new MouseEvent("click", { bubbles: true })); }}
                data-testid={`house-chip-${i}`}
              >
                {i === myIndex ? "You" : cleanHeading(m.name)}
              </button>
            ))}
          </div>
        )}
        <Link to={`/groups/${id}`} className="house-back-link" data-testid="draw-back-to-group-link">Back to {g.name}</Link>
      </div>
      {unwrapOpen && data.match && (() => {
        const full = cleanHeading(data.match.name || "");
        const first = full.split(" ")[0] || full;
        const qs = new URLSearchParams(window.location.search);
        const forceFresh = qs.get("unwrap") === "1" || qs.get("opened") === "0";
        const origin = window.location.origin;
        const params = new URLSearchParams({
          name: full,
          first,
          list: data.match.list_status === "bad" || (!data.match.list_status && data.match.status === "bad") ? "bad" : "good",
          wish: `${origin}/groups/${id}/match-wishlist`,
          ideas: `${origin}/groups/${id}/match-wishlist#ideas`,
          opened: alreadyOpened && !forceFresh ? "1" : "0",
        });
        return createPortal(
          <iframe
            key="gift-frame"
            title="Your Secret Santa gift"
            src={`/gift.html?${params.toString()}`}
            className="gift-frame"
            style={{ opacity: frameReady ? 1 : 0, transition: "opacity .2s ease" }}
            data-testid="gift-iframe"
            onLoad={(e) => {
              const f = e.currentTarget;
              try { f.focus(); } catch {}
              // gift.html gives the card buttons z-index 6, so they show through the wrapping
              // paper. Hide them until the card is revealed (.gift.done) without editing the file.
              try {
                const doc = f.contentDocument;
                if (doc && !doc.getElementById("ss-hide-card-actions")) {
                  const st = doc.createElement("style");
                  st.id = "ss-hide-card-actions";
                  st.textContent = ".gift:not(.done) #cardActions, .gift:not(.done) .card a.wish { visibility: hidden !important; pointer-events: none !important; } .unwrap-pattern { display: none !important; } .gift.done .bowsvg { display: none !important; }";
                  doc.head.appendChild(st);
                }
                // Badge: same source as Santa's list. Hidden until the real status is written.
                if (doc && !doc.getElementById("ss-badge-guard")) {
                  const bg = doc.createElement("style");
                  bg.id = "ss-badge-guard";
                  bg.textContent = ".card #status:not(.ss-ready) { visibility: hidden !important; }";
                  doc.head.appendChild(bg);
                }
                giftFrameRef.current = f;
                applyBadge(f, listStatus);
                // Make the whole bow + both tails one drag target: a transparent hit area inside
                // #bowG (inherits its pointer-events, so it switches off once the ribbon is untied).
                const bowG = doc.getElementById("bowG");
                if (bowG && !doc.getElementById("ss-bow-hit")) {
                  const hit = doc.createElementNS("http://www.w3.org/2000/svg", "rect");
                  hit.setAttribute("id", "ss-bow-hit");
                  hit.setAttribute("x", "62"); hit.setAttribute("y", "-78");
                  hit.setAttribute("width", "236"); hit.setAttribute("height", "190");
                  hit.setAttribute("rx", "40");
                  hit.setAttribute("fill", "transparent");
                  bowG.insertBefore(hit, bowG.firstChild);
                }
                // Gift countdown ribbon on the reveal card: days until the group's exchange.
                const dLeft = daysUntil(g?.exchange_date);
                const msgEl = doc.getElementById("msg");
                if (msgEl && dLeft != null && dLeft >= 0 && !doc.getElementById("ss-countdown")) {
                  if (!doc.getElementById("ss-countdown-style")) {
                    const cs = doc.createElement("style");
                    cs.id = "ss-countdown-style";
                    cs.textContent = ".ss-countdown { display: inline-flex; align-items: center; gap: 6px; margin: 6px 0 2px; padding: 5px 20px; background: #E8B64C; color: #3A0A12; font: 700 0.8rem/1.2 var(--body); letter-spacing: 0; clip-path: polygon(0 0, 100% 0, calc(100% - 9px) 50%, 100% 100%, 0 100%, 9px 50%); box-shadow: inset 0 -2px 0 rgba(122,16,32,.18); } .ss-countdown svg { width: 14px; height: 14px; flex: none; } .gift:not(.done) .ss-countdown { visibility: hidden; }";
                    doc.head.appendChild(cs);
                  }
                  const rib = doc.createElement("span");
                  rib.id = "ss-countdown";
                  rib.className = "ss-countdown";
                  rib.setAttribute("data-testid", "gift-countdown");
                  rib.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
                  const label = doc.createElement("span");
                  label.textContent = dLeft === 0 ? "Exchange day is today!" : `${dLeft} ${dLeft === 1 ? "day" : "days"} until the exchange`;
                  rib.appendChild(label);
                  msgEl.insertAdjacentElement("afterend", rib);
                }
              } catch {}
              setFrameReady(true);
              // Soft ribbon-rustle and paper-tear sounds, synthesised from the parent.
              try {
                if (giftSoundsOffRef.current) giftSoundsOffRef.current();
                giftSoundsOffRef.current = attachGiftSounds(f);
              } catch {}
              // Focus lives inside the iframe, so Esc must be heard there too (same origin).
              try {
                f.contentWindow.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeUnwrapRef.current(); });
              } catch {}
            }}
          />,
          document.body
        );
      })()}
    </div>
  );
}
