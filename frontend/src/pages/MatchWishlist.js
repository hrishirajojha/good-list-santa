import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Check, Gift, Sparkles } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { Spinner } from "@/components/Decor";
import { cleanHeading } from "@/lib/text";

/**
 * Recipient wishlist for the signed-in Santa. Visible for BOTH Good and Bad listers.
 *  - Good: standard wishlist, each item has an "I'll get this" tick.
 *  - Bad: adds a red ribbon banner at the top explaining the wishlist is optional,
 *         and a secondary "Light-hearted ideas" section if they'd rather improvise.
 */
export default function MatchWishlist() {
  const { id: groupId } = useParams();
  const [data, setData] = useState(null);           // { drawn, match, group }
  const [claimed, setClaimed] = useState(new Set()); // wish ids
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    api.get(`/groups/${groupId}/my-match`)
      .then((r) => {
        setData(r.data);
        const list = r.data?.match?.claimed_wish_ids || [];
        setClaimed(new Set(list));
      })
      .catch((e) => toast.error(errMsg(e)));
  }, [groupId]);

  useEffect(() => {
    if (!data || typeof window === "undefined") return;
    if (window.location.hash === "#ideas") {
      const el = document.getElementById("ideas");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [data]);

  const match = data?.match;
  const good = match?.status === "good";
  const firstName = useMemo(() => (match?.name || "").split(" ")[0] || match?.name || "", [match?.name]);
  const wishes = match?.wishlist || [];
  const ideas = match?.ideas || [];

  const toggleClaim = async (wishId) => {
    if (busy) return;
    const isClaimed = claimed.has(wishId);
    setBusy(wishId);
    try {
      if (isClaimed) {
        await api.delete(`/groups/${groupId}/match/claim/${wishId}`);
        setClaimed((prev) => { const n = new Set(prev); n.delete(wishId); return n; });
      } else {
        await api.post(`/groups/${groupId}/match/claim`, { wish_id: wishId });
        setClaimed((prev) => { const n = new Set(prev); n.add(wishId); return n; });
        toast.success("Noted. Your Santa book has a new line.");
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <div className="photo-bg photo-golden page"><Spinner label="Fetching the list…" /></div>;

  if (!data.drawn || !match) {
    return (
      <div className="photo-bg photo-golden page">
        <div className="page-inner">
          <div className="lace lace-ribbons mx-auto max-w-lg text-center" data-testid="match-wishlist-not-drawn">
            <span className="label-mono">Secret Santa</span>
            <h1 className="font-script m-0 text-5xl text-[color:var(--cream-text)]">Nothing to see yet</h1>
            <p className="m-0 mt-2">The draw hasn’t happened in this group. Come back once the organiser runs it.</p>
            <Link to={`/groups/${groupId}`} className="btn btn-red mt-5" data-testid="match-wishlist-back">
              <ArrowLeft size={16} aria-hidden="true" /> Back to the group
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const backHouseLink = `/groups/${groupId}/draw`;

  return (
    <div className="photo-bg photo-golden page" data-testid="match-wishlist-page">
      <div className="page-inner">
        <div className="mb-4 flex items-center justify-between">
          <Link to={backHouseLink} className="btn btn-ghost btn-sm" data-testid="match-wishlist-back-to-house">
            <ArrowLeft size={16} aria-hidden="true" /> Back to the house
          </Link>
        </div>

        <header className="mb-6 text-center">
          <span className="label-mono text-[color:var(--gold-soft)]">You’re Santa for</span>
          <h1 className="font-script m-0 text-[clamp(2.8rem,7vw,4.6rem)] text-[color:var(--cream-text)]" data-testid="match-wishlist-name">
            {cleanHeading(match.name)}
          </h1>
          <p className="m-0 mt-2 italic text-[color:var(--gold-soft)]" data-testid="match-wishlist-rule">
            {good
              ? "Pick something from their wishlist."
              : `Santa says anything goes for ${firstName}. Their wishlist is still here if you’d like a hint.`}
          </p>
        </header>

        <section className="lace lace-ribbons mx-auto max-w-2xl" aria-label="Recipient wishlist" data-testid="match-wishlist-card">
          {!good && (
            <div className="bad-ribbon" role="note" data-testid="match-wishlist-bad-banner">
              Bad list: these are optional. Santa won’t mind either way.
            </div>
          )}

          <h2 className="m-0 mt-2 text-2xl font-extrabold" data-testid="match-wishlist-heading">
            {firstName}’s wishlist
          </h2>

          {wishes.length === 0 ? (
            <p className="m-0 mt-4 italic" data-testid="match-wishlist-empty">
              {firstName} hasn’t added any wishes yet. {(match.is_leader || match.list_status === "quizmaster") ? "Drop them a hint." : good ? "You could nudge the organiser to remind them." : "Pick something you think they’d like — or use the ideas below."}
            </p>
          ) : (
            <ol className="m-0 mt-5 flex list-none flex-col gap-3 p-0" data-testid="match-wishlist-items">
              {wishes.map((w, i) => {
                const picked = claimed.has(w.id);
                return (
                  <li
                    key={w.id}
                    className="match-wish-row"
                    data-testid="match-wishlist-item"
                    data-picked={picked ? "true" : "false"}
                  >
                    <span className="match-wish-index" aria-hidden="true">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <b className="block break-words text-lg" data-testid="match-wishlist-item-title">{w.title}</b>
                      {w.note && <p className="m-0 mt-0.5 break-words italic">{w.note}</p>}
                    </div>
                    <button
                      type="button"
                      className="match-pick-btn"
                      aria-pressed={picked}
                      onClick={() => toggleClaim(w.id)}
                      disabled={busy === w.id}
                      data-testid={`match-wishlist-pick-${i}`}
                    >
                      {picked ? (
                        <><Check size={16} aria-hidden="true" /> I’ll get this</>
                      ) : (
                        <><Gift size={16} aria-hidden="true" /> I’ll get this</>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {!good && ideas.length > 0 && (
          <section id="ideas" className="lace lace-sugar mx-auto mt-10 max-w-2xl" aria-labelledby="ideas-title" data-testid="match-wishlist-ideas">
            <span className="label-mono text-[color:var(--card-pine)]">If you’d rather improvise</span>
            <h2 id="ideas-title" className="m-0 mt-1 flex items-center gap-2 text-2xl font-extrabold">
              <Sparkles size={22} aria-hidden="true" /> Light-hearted ideas
            </h2>
            <p className="m-0 mt-2 italic">Anything goes for {firstName}. Pick one if you’re stuck.</p>
            <ul className="m-0 mt-4 flex list-none flex-col gap-2 p-0">
              {ideas.map((idea, i) => (
                <li key={i} className="match-idea-row" data-testid={`match-wishlist-idea-${i}`}>
                  <span className="match-idea-dot" aria-hidden="true" />
                  {idea}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
