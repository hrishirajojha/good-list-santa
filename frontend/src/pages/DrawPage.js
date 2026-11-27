import React, { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Lock, Sparkles } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { money, niceDate } from "@/lib/format";
import { Bow, PageTitle, Spinner, WaxSeal } from "@/components/Decor";

const PAPERS = [
  { cls: "paper-plaid", ribbon: "#C41E3A", label: "plaid" },
  { cls: "paper-polka", ribbon: "#E8B64C", label: "polka dot" },
  { cls: "paper-candy", ribbon: "#1F4A33", label: "candy stripe" },
  { cls: "paper-gold", ribbon: "#C41E3A", label: "gold" },
  { cls: "paper-pink", ribbon: "#C41E3A", label: "pink sparkle" },
  { cls: "paper-stars", ribbon: "#E8B64C", label: "green stars" },
];
const SIZES = ["mid", "tall", "short", "mid", "short", "tall", "short", "mid", "tall", "tall", "mid", "short"];

export default function DrawPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [opened, setOpened] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const revealRef = useRef(null);

  useEffect(() => {
    api.get(`/groups/${id}/my-match`).then((r) => setData(r.data)).catch((e) => toast.error(errMsg(e)));
  }, [id]);

  const open = (i) => {
    if (opened !== null) return;
    setOpened(i);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => {
      setRevealed(true);
      setTimeout(() => revealRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }), 60);
      setTimeout(() => revealRef.current?.focus({ preventScroll: true }), 400);
    }, reduce ? 0 : 700);
  };

  if (!data) return <div className="photo-bg photo-golden page"><Spinner label="Wrapping the gifts…" /></div>;
  const g = data.group;

  if (!data.drawn || !data.match) {
    return (
      <div className="photo-bg photo-golden page">
        <div className="page-inner">
          <PageTitle script="Not yet!" plain="The gifts are still being wrapped." />
          <div className="lace lace-quilt mx-auto max-w-lg text-center" data-testid="draw-not-ready">
            <p className="m-0 text-lg">{data.drawn ? "You joined after the draw, so you don’t have a match in this group." : "The organiser hasn’t drawn names yet. Take the quiz and write your wishlist while you wait."}</p>
            <Link to={`/groups/${id}`} className="btn btn-red mt-5" data-testid="draw-back-link">Back to {g.name}</Link>
          </div>
        </div>
      </div>
    );
  }

  const m = data.match;
  const good = m.status === "good";

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner">
        <PageTitle script="Pick a gift" plain="Any gift. They all say the same thing. It’s Christmas, not a lottery." testId="draw-title" />
        <ul className="gift-wall m-0 list-none p-0 pt-12" aria-label="Wall of wrapped gifts" data-testid="draw-gift-wall">
          {SIZES.map((size, i) => {
            const p = PAPERS[i % PAPERS.length];
            return (
              <li key={i} className="pt-10">
                <button type="button" className={`gift ${opened === i ? "opened" : opened !== null ? "dim" : ""}`} onClick={() => open(i)} aria-label={`Open the ${p.label} gift`} data-testid={`draw-gift-${i}`} style={{ "--ribbon": p.ribbon }}>
                  <div className={`box ${size} ${p.cls}`}>
                    <span className="ribbon-v" />
                    <span className="ribbon-h" />
                  </div>
                  <span className="lid-group" aria-hidden="true">
                    <span className={`lid ${p.cls}`} />
                    <Bow colour={p.ribbon} knot={p.ribbon === "#E8B64C" ? "#C41E3A" : "#E8B64C"} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {revealed && (
          <section ref={revealRef} tabIndex={-1} className="lace lace-quilt fade-up mx-auto mt-14 max-w-3xl scroll-mt-28 outline-none" aria-live="polite" data-testid="draw-reveal-card">
            <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
              <WaxSeal status={m.status} score={m.score} max={m.max} mini animate testId="draw-reveal-seal" />
              <div>
                <span className="label-mono text-[color:var(--card-pine)]">Top secret · {g.name}</span>
                <h2 className="m-0 mt-1 text-[clamp(1.9rem,5vw,2.8rem)] font-extrabold leading-tight" data-testid="draw-reveal-name">
                  You’re Santa for <span className="text-[color:var(--red)]">{m.name}</span>
                </h2>
                <p className="m-0 mt-2 text-lg" data-testid="draw-reveal-status">
                  {m.waved_through ? <>{m.name} skipped Santa’s quiz, so the organiser waved them onto the <b>Good list</b>.</>
                    : <>{m.name} is on Santa’s <b>{good ? "Good" : "Bad"} list</b> ({m.score}/{m.max} nice points).</>}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-solid border-[rgba(58,10,18,.12)] pt-6">
              {good ? (
                <div data-testid="draw-reveal-wishlist">
                  <h3 className="m-0 text-xl font-extrabold">Good list means rules: you must pick from their wishlist.</h3>
                  {m.wishlist.length === 0 ? (
                    <p className="mt-3 italic">Their wishlist is empty for now. Check back closer to the day; wishes appear here as soon as they add them.</p>
                  ) : (
                    <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
                      {m.wishlist.map((w) => (
                        <li key={w.id} className="wish-tag rounded-xl bg-[#fffaf3] py-3 pl-10 pr-4 shadow-[0_0_0_1.5px_rgba(58,10,18,.2)]" data-testid="draw-wish-item">
                          <b className="text-lg">{w.title}</b>
                          {w.note && <p className="m-0 mt-0.5 italic">{w.note}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div data-testid="draw-reveal-locked">
                  <h3 className="m-0 flex items-center gap-2 text-xl font-extrabold"><Lock size={18} aria-hidden="true" /> Their wishlist is locked.</h3>
                  <p className="m-0 mt-2 text-lg">Bad list means freedom: give anything you like within {money(g.budget, g.currency)}. Some festive suggestions:</p>
                  <ul className="m-0 mt-4 grid list-none gap-3 p-0 sm:grid-cols-2">
                    {m.ideas.map((idea) => (
                      <li key={idea} className="flex items-center gap-2 rounded-xl bg-[#fffaf3] px-4 py-3 shadow-[0_0_0_1.5px_rgba(58,10,18,.2)]" data-testid="draw-idea-item"><Sparkles size={16} className="shrink-0 text-[color:var(--red)]" aria-hidden="true" /> {idea}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <p className="label-mono m-0 mt-6">Budget {money(g.budget, g.currency)} · Exchange {niceDate(g.exchange_date)} · Keep it secret</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to={`/groups/${id}`} className="btn btn-pine btn-sm" data-testid="draw-back-to-group-link">Back to {g.name}</Link>
              <button className="btn btn-ghost btn-sm" onClick={() => { setRevealed(false); setOpened(null); }} data-testid="draw-rewrap-button">Re-wrap the gifts</button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
