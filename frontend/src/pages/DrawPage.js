import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { Spinner } from "@/components/Decor";
import buildScene from "@/lib/house/buildScene";
import UnwrapGift from "@/components/UnwrapGift";
import { useAuth } from "@/context/AuthContext";

const OPENED_KEY = (gid) => `secretsanta.gift_opened.${gid}`;

export default function DrawPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [group, setGroup] = useState(null);
  const [members, setMembers] = useState(null);
  const [unwrapOpen, setUnwrapOpen] = useState(false);
  const [alreadyOpened, setAlreadyOpened] = useState(false);
  const houseRef = useRef(null);
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const smallScreen = typeof window !== "undefined" && window.innerWidth < 560;

  useEffect(() => {
    Promise.all([api.get(`/groups/${id}/my-match`), api.get(`/groups/${id}`)]).then(([a, b]) => { setData(a.data); setGroup(b.data.group); setMembers(b.data.members || []); }).catch((e) => toast.error(errMsg(e)));
    try { if (sessionStorage.getItem(OPENED_KEY(id)) === "1") setAlreadyOpened(true); } catch {}
  }, [id]);

  const g = group || data?.group;
  const myIndex = (members || []).findIndex((m) => m.id === user?.id || m.user_id === user?.id);
  const mates = (members || []).map((m) => ({ name: (m.name || "").split(" ")[0] || m.name || "", joined: m.joined !== false }));

  useEffect(() => {
    if (!houseRef.current || !mates.length || !g) return;
    houseRef.current.innerHTML = buildScene(mates, Math.max(0, myIndex), g.name || "Our team");
    const wins = houseRef.current.querySelectorAll(".win");
    wins.forEach((win) => {
      const i = +win.dataset.i;
      const m = mates[i];
      const act = () => {
        if (i === myIndex) {
          if (!data?.drawn || !data?.match) { toast.message("The draw hasn\u2019t happened yet. Check back soon."); return; }
          const hr = houseRef.current.getBoundingClientRect(), wr = win.getBoundingClientRect();
          houseRef.current.style.transformOrigin = ((wr.left + wr.width / 2 - hr.left) / hr.width * 100) + "% " + ((wr.top + wr.height / 2 - hr.top) / hr.height * 100) + "%";
          if (!reduce) { houseRef.current.style.transform = "scale(3.2)"; houseRef.current.classList.add("zoom"); }
          setTimeout(() => setUnwrapOpen(true), reduce ? 0 : 700);
        } else if (!m.joined) toast.message(`${m.name} hasn\u2019t moved in yet.`);
        else toast.message(`That\u2019s ${m.name}\u2019s window. Follow the sparkles to yours.`);
      };
      win.addEventListener("click", act);
      win.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } });
    });
    // animated flakes and sparkles
    const svg = houseRef.current.querySelector("svg");
    if (!svg) return;
    const NS = "http://www.w3.org/2000/svg";
    const mineG = svg.querySelector(".win.mine .halo");
    const target = mineG ? { x: +mineG.getAttribute("cx"), y: +mineG.getAttribute("cy") } : { x: 500, y: 500 };
    const flakeParent = svg.querySelector("#flakes"), sparkParent = svg.querySelector("#sparkles");
    const flakes = Array.from({ length: 110 }, (_, i) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("r", (0.8 + ((i * 37) % 10) / 6).toFixed(2)); c.setAttribute("fill", "#fff"); c.setAttribute("opacity", (0.45 + ((i * 13) % 10) / 20).toFixed(2)); flakeParent && flakeParent.append(c); return { c, x: (i * 97) % 1000, y0: (i * 151) % 1060, v: 18 + ((i * 29) % 30), ph: i }; });
    const sparks = data?.drawn && mineG ? Array.from({ length: 46 }, (_, i) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("fill", i % 3 ? "#ffd98a" : "#fff4d6"); sparkParent && sparkParent.append(c); return { c, off: i / 46, j: ((i * 53) % 17) - 8, r: 1.2 + ((i * 7) % 5) * 0.45 }; }) : [];
    const P0 = { x: 795, y: 755 }, P1 = { x: 960, y: 420 }, P2 = { x: 180, y: 560 }, P3 = target;
    const bez = (t, a, b, c, d) => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d;
    let raf = 0;
    const tick = (now) => { const T = now / 1000; for (const f of flakes) { const y = (f.y0 + T * f.v) % 1060, x = f.x + 10 * Math.sin(T * 0.8 + f.ph); f.c.setAttribute("cx", x.toFixed(1)); f.c.setAttribute("cy", y.toFixed(1)); } for (const p of sparks) { const t = (T * 0.11 + p.off) % 1; const x = bez(t, P0.x, P1.x, P2.x, P3.x) + p.j * Math.sin(T * 2 + p.off * 20) * (1 - t); const y = bez(t, P0.y, P1.y, P2.y, P3.y) + p.j * Math.cos(T * 2 + p.off * 20) * (1 - t); p.c.setAttribute("cx", x.toFixed(1)); p.c.setAttribute("cy", y.toFixed(1)); p.c.setAttribute("r", (p.r * (0.6 + 0.4 * Math.sin(T * 5 + p.off * 30))).toFixed(2)); p.c.setAttribute("opacity", (Math.sin(Math.PI * t) * 0.95).toFixed(2)); } if (!reduce) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [members, g, myIndex, data?.drawn, data?.match, reduce]);

  const closeUnwrap = () => { setUnwrapOpen(false); if (houseRef.current) { houseRef.current.style.transform = ""; houseRef.current.classList.remove("zoom"); } };
  const onOpened = () => { try { sessionStorage.setItem(OPENED_KEY(id), "1"); } catch {}; setAlreadyOpened(true); };

  if (!data || !g) return <div className="photo-bg photo-golden page"><Spinner label="Lighting the windows\u2026" /></div>;

  return (
    <div className="photo-bg photo-golden page house-page" data-testid="draw-page">
      <div className="page-inner house-inner">
        <header className="house-head">
          <h1 className="house-title" data-testid="draw-title">{g.name + "\u2019s"} house</h1>
          <p className="house-sub">A window for each of you. Follow the sparkles to yours.</p>
        </header>
        <div ref={houseRef} className="house" id="house" aria-label={`${g.name} house`} />
        {smallScreen && mates.length > 0 && (
          <ul className="house-names" aria-label="Members" data-testid="house-names">
            {mates.map((m, i) => (<li key={i}>{i === myIndex ? "You" : m.name}{!m.joined && " \u2014 not joined"}</li>))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const svg = houseRef.current && houseRef.current.querySelector("svg"); if (!svg) return; svg.querySelectorAll("#sparkles circle").forEach((c) => { c.setAttribute("opacity", "0"); }); setTimeout(() => { if (houseRef.current) houseRef.current.setAttribute("data-spark-replay", String(Date.now())); }, 50); }} data-testid="house-watch-spark-again">Watch the spark again</button>
          <Link to={`/groups/${id}`} className="btn btn-ghost btn-sm" data-testid="draw-back-to-group-link">Back to {g.name}</Link>
        </div>
      </div>
      <UnwrapGift open={unwrapOpen} onClose={closeUnwrap} match={data.match} group={g} onOpened={onOpened} alreadyOpened={alreadyOpened && unwrapOpen} groupId={id} />
    </div>
  );
}
