import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, X, Share2, Download, Link2, RotateCcw, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { api, errMsg } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { shortDateTime } from "@/lib/format";
import { renderVerdictCard, reaction } from "@/lib/shareCard";
import { CandyBar, SantaFrame, Spinner } from "@/components/Decor";
import { ErrorBoundary } from "@/components/ErrorBoundary";

const CLUES = ["Price tag still on", "Came in a gift bag", "Handwritten note", "Smells like a regift", "From my wishlist"];
const THINKING = ["Checking it twice…", "Sniffing for regift…", "Consulting the elves…", "Weighing the wrapping…", "Adjusting my spectacles…"];

function resizeImage(file, max = 1024) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("image"));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("image"));
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

const isPngDataUrl = (u) => typeof u === "string" && u.startsWith("data:image/png");

// Decode a data URL into a Blob for the native share sheet (navigator.share needs a File).
function dataUrlToBlob(dataUrl) {
  const [head, b64] = dataUrl.split(",");
  const mime = (head.match(/data:([^;]+)/) || [])[1] || "image/png";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

function PlainVerdict({ v }) {
  return (
    <article className="lace lace-berry" data-testid="judge-verdict-fallback">
      <p className="m-0 text-xl italic">“{String(v?.description ?? "")}”</p>
      <p className="m-0 mt-3 text-3xl font-extrabold" data-testid="judge-verdict-fallback-score">{Number(v?.score) || 0}/10</p>
      {v?.headline && <p className="m-0 mt-3 text-xl font-extrabold">{String(v.headline)}</p>}
      {v?.reasoning && <p className="m-0 mt-2 text-lg">{String(v.reasoning)}</p>}
      {v?.sentence && <p className="m-0 mt-3 italic">The sentence: {String(v.sentence)}</p>}
    </article>
  );
}

function VerdictCard({ v }) {
  return (
    <article className="lace lace-berry fade-up" data-testid="judge-verdict-card">
      <span className="label-mono text-[color:var(--card-pine)]">The verdict · {shortDateTime(v.created_at)}</span>
      <blockquote className="m-0 mt-3 border-l-4 border-[color:var(--gold)] pl-4 text-xl italic leading-snug" data-testid="judge-verdict-gift">“{v.description}”</blockquote>
      {Array.isArray(v.clues) && v.clues.length > 0 && <p className="label-mono m-0 mt-3">Clues: {v.clues.join(" · ")}</p>}
      <div className="mt-6 flex items-end gap-3">
        <span className="candy-text text-[5.5rem] leading-[.9]" data-testid="judge-verdict-score">{v.score}/10</span>
        <span className="label-mono pb-2">effort</span>
      </div>
      <div className="mt-4"><CandyBar score={v.score} max={10} testId="judge-score-progress" /></div>
      <h2 className="m-0 mt-6 text-[clamp(1.6rem,4vw,2.2rem)] font-extrabold leading-tight" data-testid="judge-verdict-headline">{v.headline}</h2>
      <p className="m-0 mt-3 text-lg leading-relaxed" data-testid="judge-verdict-reasoning">{v.reasoning}</p>
      <p className="m-0 mt-4 rounded-xl bg-[color:var(--blush)] px-4 py-3" data-testid="judge-verdict-sentence"><span className="label-mono">The sentence: </span><span className="italic">{v.sentence}</span></p>
      {v.photo && <img src={v.photo} loading="lazy" decoding="async" alt="The gift in question" className="mt-4 max-h-48 rounded-lg border-2 border-[color:var(--gold)] object-cover" />}
      <p className="font-script m-0 mt-4 text-right text-5xl text-[color:var(--cream-text)]">— Santa</p>
    </article>
  );
}

export default function Judge() {
  const [desc, setDesc] = useState("");
  const [clues, setClues] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [think, setThink] = useState(0);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const [verdict, setVerdict] = useState(null);
  const [history, setHistory] = useState(null);
  const [shareImg, setShareImg] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const fileRef = useRef(null);
  const showRef = useRef(null);
  const origin = window.location.origin;

  useEffect(() => {
    api.get("/verdicts").then((r) => setHistory(r.data.verdicts)).catch(() => setHistory([]));
  }, []);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setThink((i) => (i + 1) % THINKING.length), 1800);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    setShareImg(null);
    if (!verdict) return;
    let alive = true;
    renderVerdictCard(verdict, origin)
      .then((b) => { if (alive && isPngDataUrl(b)) setShareImg(b); })
      .catch(() => {});
    return () => { alive = false; };
  }, [verdict, origin]);

  // The share card is a data URL string; use it directly (no object URLs to create or revoke).
  const previewUrl = isPngDataUrl(shareImg) ? shareImg : null;

  const toggle = (c) => setClues((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("That isn't a photo. Santa needs a picture.");
    try { setPhoto(await resizeImage(f)); } catch { toast.error("Couldn't read that photo. Try a JPG or PNG."); }
  };

  const submit = async (e) => {
    e?.preventDefault?.();
    if (inFlight.current) return;
    if (desc.trim().length < 3) return toast.error("Describe the gift first. Santa can’t judge thin air.");
    inFlight.current = true;
    setBusy(true);
    setFailed(false);
    setThink(0);
    try {
      const r = await api.post("/verdicts", { description: desc.trim(), clues, image_base64: photo }, { timeout: 45000 });
      const d = r?.data;
      if (!d || typeof d !== "object" || d.ok === false || typeof d.score !== "number") {
        if (d?.error === "bad_photo" && d.message) toast.error(d.message);
        setFailed(true);
        return;
      }
      setVerdict(d);
      setHistory((h) => [d, ...(h || [])]);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      setTimeout(() => showRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }), 80);
    } catch (err) {
      // never surface raw server/proxy text; only our own friendly validation messages
      const d = err?.response?.data;
      if (err?.response?.status === 401) toast.error(errMsg(err));
      else if (err?.response?.status === 422 && typeof d?.message === "string") toast.error(d.message);
      else setFailed(true);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const share = async () => {
    if (!verdict) return;
    setSharing(true);
    try {
      const dataUrl = isPngDataUrl(shareImg) ? shareImg : await renderVerdictCard(verdict, origin);
      if (!isPngDataUrl(dataUrl)) throw new Error("share-card: not a PNG data URL");
      const blob = dataUrlToBlob(dataUrl);
      const file = new File([blob], `santa-verdict-${verdict.score}-out-of-10.png`, { type: "image/png" });
      const text = `Santa judged my Secret Santa gift: ${verdict.score}/10. Get yours judged: ${origin}`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text, title: "Santa's verdict" });
          return;
        } catch (e) {
          if (e?.name === "AbortError") return;
        }
      }
      if (!isPngDataUrl(shareImg)) setShareImg(dataUrl);
      setShareOpen(true);
    } catch {
      toast.error("Couldn't make the card. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const removeVerdict = async (v) => {
    try {
      await api.delete(`/verdicts/${v.id}`);
      setHistory((h) => h.filter((x) => x.id !== v.id));
      if (verdict?.id === v.id) setVerdict(null);
      toast.success("Verdict shredded.");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const FAIL = "My elves dropped the scroll. Try again?";
  const santaSays = busy ? THINKING[think] : failed ? FAIL : verdict ? reaction(verdict.score) : "Tell me everything. Tag on? Smells of someone else’s cupboard?";
  const moodForScore = (s) => (s >= 7 ? "good" : s >= 4 ? "meh" : "bad");
  const formSantaMood = verdict && !busy && !failed ? moodForScore(verdict.score) : "meh";
  const verdictSantaMood = verdict ? moodForScore(verdict.score) : "meh";

  return (
    <div className="photo-bg photo-golden page">
      <div className="page">
        <div className="page-inner grid items-start gap-10 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-6 lg:sticky lg:top-28">
            <SantaFrame says={santaSays} mood={formSantaMood} plaque="The Judge" testId="judge-santa-frame" />
            {failed && !busy && (
              <button type="button" className="btn btn-red" onClick={() => submit()} data-testid="judge-retry-button">Try again</button>
            )}
          </div>
          <form className="lace lace-berry" onSubmit={submit} data-testid="judge-form">
            <span className="label-mono text-[color:var(--card-pine)]">Judge my gift</span>
            <h1 className="font-script m-0 mt-1 text-[clamp(2.8rem,8vw,4.6rem)] font-normal leading-[1.05] text-[color:var(--cream-text)]">What did you get?</h1>
            <label htmlFor="j-desc" className="field-label mt-5">Describe the gift <span className="normal-case tracking-normal">· {800 - desc.length} left</span></label>
            <textarea id="j-desc" className="ss-input" value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 800))} placeholder="A vanilla candle, still in its shop bag, with a card that just says 'Hi'." data-testid="judge-gift-textarea" />
            <fieldset className="m-0 mt-5 border-0 p-0">
              <legend className="field-label">Clues (tap all that apply)</legend>
              <div className="flex flex-wrap gap-2">
                {CLUES.map((c) => (
                  <button key={c} type="button" className="chip" aria-pressed={clues.includes(c)} onClick={() => toggle(c)} data-testid={`judge-clue-chip-${c.toLowerCase().replace(/\s+/g, "-")}`}>{c}</button>
                ))}
              </div>
            </fieldset>
            <div className="mt-5">
              <span className="field-label">Photo (optional)</span>
              <input ref={fileRef} type="file" accept="image/*" className="sr-only" id="j-photo" onChange={onFile} data-testid="judge-photo-input" />
              {photo ? (
                <div className="flex items-center gap-3">
                  <img src={photo} alt="Your gift" className="h-24 w-24 rounded-lg border-2 border-[color:var(--gold)] object-cover" data-testid="judge-photo-preview" />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPhoto(null)} data-testid="judge-photo-remove-button"><X size={15} aria-hidden="true" /> Remove photo</button>
                </div>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} data-testid="judge-photo-button"><Camera size={16} aria-hidden="true" /> Add a photo</button>
              )}
            </div>
            <button className="btn btn-red mt-7 w-full sm:w-auto" disabled={busy} aria-busy={busy} data-testid="judge-submit-button">{busy ? "Santa is thinking…" : "Ask Santa for a verdict"}</button>
            {failed && !busy && <p className="m-0 mt-3 italic" role="alert" data-testid="judge-error-note">{FAIL} <button type="button" className="link-btn" onClick={() => submit()} data-testid="judge-retry-link">Retry</button></p>}
          </form>
        </div>
      </div>
      <section ref={showRef} className="tx-checker scroll-mt-24 px-4 py-14" aria-label="Verdict showcase" data-testid="judge-verdict-showcase">
        <div className="mx-auto max-w-[1120px]">
          {busy ? (
            <Spinner label="Santa is deliberating. No bribes." />
          ) : failed ? (
            <div className="flex flex-col items-center gap-4 text-center" data-testid="judge-showcase-error">
              <p className="speech tail-down m-0">{FAIL}</p>
              <button type="button" className="btn btn-red" onClick={() => submit()} data-testid="judge-showcase-retry-button">Try again</button>
            </div>
          ) : verdict ? (
            <ErrorBoundary
              name="verdict-card"
              resetKey={verdict.id || verdict.score}
              fallback={<PlainVerdict v={verdict} />}
            >
            <div className="grid items-start gap-10 md:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <VerdictCard v={verdict} />
                <div className="mt-6 flex flex-wrap gap-3">
                  <button className="btn btn-red" onClick={share} disabled={sharing} data-testid="judge-share-button"><Share2 size={18} aria-hidden="true" /> {sharing ? "Wrapping the card…" : "Share"}</button>
                  <button className="btn btn-outline-light" onClick={() => { setVerdict(null); setDesc(""); setClues([]); setPhoto(null); window.scrollTo({ top: 0, behavior: "smooth" }); }} data-testid="judge-another-button"><RotateCcw size={16} aria-hidden="true" /> Judge another</button>
                </div>
              </div>
              <SantaFrame says={reaction(verdict.score)} mood={verdictSantaMood} plaque="Case closed" testId="judge-verdict-santa" />
            </div>
            </ErrorBoundary>
          ) : (
            <p className="m-0 text-center text-xl italic text-[color:var(--cream-text)]" data-testid="judge-showcase-empty">The verdict will appear here, signed and sealed.</p>
          )}

          <div className="mt-14">
            <h2 className="font-script m-0 text-center text-[clamp(2.6rem,6vw,4rem)] font-normal text-[color:var(--cream-text)]">Everything Santa has judged for you</h2>
            {history === null ? (
              <Spinner />
            ) : history.length === 0 ? (
              <p className="m-0 mt-2 text-center italic text-[color:var(--gold-soft)]">No verdicts yet. Your first gift is waiting to be judged.</p>
            ) : (
              <ul className="m-0 mt-6 grid list-none gap-6 p-0 md:grid-cols-2" data-testid="judge-verdict-history">
                {history.map((h) => (
                  <li key={h.id} className="lace lace-berry lace-compact" data-testid="judge-history-item">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="label-mono">{shortDateTime(h.created_at)}</span>
                        <p className="m-0 mt-1 text-xl font-extrabold leading-tight">{h.headline}</p>
                        <p className="m-0 mt-1 truncate italic">“{h.description}”</p>
                      </div>
                      <span className="shrink-0 text-4xl font-extrabold text-[color:var(--red)]">{h.score}<span className="text-lg text-[color:var(--ink)]">/10</span></span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button className="btn btn-pine btn-sm" onClick={() => { setVerdict(h); showRef.current?.scrollIntoView({ behavior: "smooth" }); }} data-testid="judge-history-view-button">View</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => removeVerdict(h)} aria-label="Delete this verdict" data-testid="judge-history-delete-button"><Trash2 size={15} aria-hidden="true" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto border-2 border-[color:var(--gold)] bg-[color:var(--cream)] text-[color:var(--ink)]" data-testid="judge-share-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif-ss text-2xl font-extrabold">Your verdict card</DialogTitle>
            <DialogDescription className="font-serif-ss text-base text-[color:var(--ink)]">This device can’t share images directly, so download it or copy the link.</DialogDescription>
          </DialogHeader>
          <ErrorBoundary name="share-dialog" resetKey={previewUrl || "none"} testId="judge-share-fallback">
          {previewUrl && <img src={previewUrl} loading="lazy" decoding="async" alt="Verdict card preview" className="mx-auto w-full max-w-[320px] rounded-lg shadow-lg" data-testid="judge-share-preview" />}
          <div className="flex flex-wrap justify-center gap-3">
            {previewUrl && (
              <a className="btn btn-red" href={previewUrl} download={`santa-verdict-${verdict?.score}-out-of-10.png`} data-testid="judge-download-button"><Download size={16} aria-hidden="true" /> Download image</a>
            )}
            <button className="btn btn-pine" onClick={async () => (await copyText(origin)) ? toast.success("Link copied. Spread the judgement.") : toast.error("Couldn't copy the link.")} data-testid="judge-copy-link-button"><Link2 size={16} aria-hidden="true" /> Copy link</button>
          </div>
          </ErrorBoundary>
        </DialogContent>
      </Dialog>
    </div>
  );
}
