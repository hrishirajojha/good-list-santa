import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Plus, X, EyeOff } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { SantaFrame, Spinner } from "@/components/Decor";

export default function Wishlist() {
  const [items, setItems] = useState(null);
  const [quiz, setQuiz] = useState(undefined);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/wishlist").then((r) => setItems(r.data.items)).catch((e) => { toast.error(errMsg(e)); setItems([]); });
    api.get("/quiz/me").then((r) => setQuiz(r.data.result)).catch(() => setQuiz(null));
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return toast.error("A wish needs a title. Santa can’t read minds (officially).");
    setBusy(true);
    try {
      const r = await api.post("/wishlist", { title: title.trim(), note: note.trim() });
      setItems((xs) => [...xs, r.data]);
      setTitle("");
      setNote("");
      toast.success("Added to your letter to Santa.");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (w) => {
    try {
      await api.delete(`/wishlist/${w.id}`);
      setItems((xs) => xs.filter((x) => x.id !== w.id));
      toast.success(`Removed “${w.title}”.`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const says = items === null ? "Let’s see…" : items.length === 0 ? "An empty list? Bold. Your Santa will panic-buy a candle." : items.length < 3 ? "Good start. One or two more hints wouldn’t hurt." : "Now that’s a proper letter. I’m impressed.";

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col items-center gap-6 lg:sticky lg:top-28 lg:self-start">
          <SantaFrame says={says} plaque="Mail Room" />
          <div className="lace lace-sugar lace-compact w-full" data-testid="wishlist-privacy-note">
            <p className="m-0 flex items-start gap-2"><EyeOff size={18} className="mt-1 shrink-0" aria-hidden="true" /> <span>Only your Secret Santa can see this. If you\u2019re on the <b>Good list</b>, they shop from it. If you\u2019re on the <b>Bad list</b>, they can still peek \u2014 it\u2019s optional for them.</span></p>
            {quiz === null && <Link to="/quiz" className="btn btn-red btn-sm mt-3 w-full" data-testid="wishlist-take-quiz-link">Take the quiz</Link>}
            {quiz && <p className="label-mono m-0 mt-3 text-[color:var(--card-pine)]">You’re on the {quiz.status === "good" ? "Good" : "Bad"} list ({quiz.score}/12)</p>}
          </div>
        </aside>

        <section className="lace lace-sugar" aria-labelledby="wl-title">
          <h1 id="wl-title" className="font-script m-0 text-[clamp(2.6rem,7vw,4.4rem)] font-normal leading-[1.1] text-[color:var(--cream-text)]" data-testid="wishlist-heading">Dear Santa, here’s what I’d love.</h1>

          <form onSubmit={add} className="mt-6 grid gap-3 rounded-2xl bg-[color:var(--blush)] p-4 sm:p-5" data-testid="wishlist-add-form">
            <div>
              <label className="field-label" htmlFor="w-title">I wish for…</label>
              <input id="w-title" className="ss-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="A mug that says MINE" data-testid="wishlist-item-title-input" />
            </div>
            <div>
              <label className="field-label" htmlFor="w-note">A short note (optional) <span className="normal-case tracking-normal">· {200 - note.length} left</span></label>
              <input id="w-note" className="ss-input" value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Size, colour, or a polite hint" data-testid="wishlist-item-note-textarea" />
            </div>
            <button className="btn btn-red justify-self-start" disabled={busy} data-testid="wishlist-add-button"><Plus size={18} aria-hidden="true" /> {busy ? "Adding…" : "Add wish"}</button>
          </form>

          {items === null ? (
            <Spinner light />
          ) : items.length === 0 ? (
            <p className="mt-8 text-center text-lg italic" data-testid="wishlist-empty">No wishes yet. Start with something you’d actually use.</p>
          ) : (
            <ol className="m-0 mt-8 flex list-none flex-col gap-3 p-0" data-testid="wishlist-items">
              {items.map((w, i) => (
                <li key={w.id} className="fade-up flex items-start gap-4 border-b border-solid border-[rgba(58,10,18,.12)] pb-3 last:border-0" data-testid="wishlist-item">
                  <span className="font-script w-8 shrink-0 text-4xl leading-none text-[color:var(--cream-text)]" aria-hidden="true">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <b className="block break-words text-xl" data-testid="wishlist-item-title">{w.title}</b>
                    {w.note && <p className="m-0 mt-0.5 break-words italic">{w.note}</p>}
                  </div>
                  <button className="btn btn-ghost btn-sm shrink-0" onClick={() => remove(w)} aria-label={`Remove ${w.title}`} data-testid="wishlist-remove-button"><X size={16} aria-hidden="true" /> Remove</button>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
