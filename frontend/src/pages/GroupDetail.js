import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Copy, Link2, Lock, Mail, Gift, RotateCcw, Trash2, Check, ScrollText, Share2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { api, errMsg } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { money, niceDate, plural, daysUntil } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { Garland, Spinner } from "@/components/Decor";
import { cleanHeading } from "@/lib/text";

function ago(iso) {
  if (!iso) return "";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

function Confirm({ open, onOpenChange, title, body, confirmLabel, onConfirm, testId }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="border-2 border-[color:var(--gold)] bg-[color:var(--cream)] text-[color:var(--ink)]" data-testid={testId}>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-serif-ss text-2xl font-extrabold">{title}</AlertDialogTitle>
          <AlertDialogDescription className="font-serif-ss text-base text-[color:var(--ink)]">{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className="btn btn-ghost m-0 border-[color:var(--ink)]" data-testid={`${testId}-cancel`}>Not yet</AlertDialogCancel>
          <AlertDialogAction className="btn btn-red m-0" onClick={onConfirm} data-testid={`${testId}-confirm`}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function NudgeRow({ name, note, lastSent, onSend, busy, testId, self = false, selfLabel = "Do it now" }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 border-b border-solid border-[rgba(58,10,18,.12)] py-2.5 last:border-0" data-testid={testId}>
      <span>
        <b>{self ? "You" : name}</b> <span className="italic">{self ? note.replace("hasn’t", "haven’t") : note}</span>
        {lastSent && <span className="label-mono ml-2 text-[color:var(--card-pine)]">Nudged {ago(lastSent)}</span>}
      </span>
      <button className="btn btn-pine btn-sm" onClick={onSend} disabled={busy} data-testid={`${testId}-remind-button`}>
        {self ? selfLabel : <><Mail size={15} aria-hidden="true" /> {busy ? "Sending…" : "Send reminder"}</>}
      </button>
    </li>
  );
}

export default function GroupDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [g, setG] = useState(null);
  const [err, setErr] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [dlg, setDlg] = useState("");
  const [emails, setEmails] = useState("");

  const load = useCallback(() => api.get(`/groups/${id}`).then((r) => setG(r.data)).catch((e) => setErr(errMsg(e))), [id]);
  useEffect(() => { load(); }, [load]);

  if (err) return <div className="photo-bg photo-golden page"><div className="page-inner"><div className="lace lace-quilt mx-auto max-w-lg text-center"><h1 className="m-0 text-3xl font-extrabold">Can’t open this group</h1><p>{err}</p><Link to="/groups" className="btn btn-red">Back to groups</Link></div></div></div>;
  if (!g) return <div className="photo-bg photo-golden page"><Spinner label="Hanging the stockings…" /></div>;

  const me = g.members.find((m) => m.id === user.id);
  const leader = g.members.find((m) => m.is_leader);
  const quizPublished = !!g.quiz_published;
  const quizLocked = !!g.quiz_locked;
  const quizMax = g.quiz_max || 0;
  const missingQuiz = quizPublished ? g.members.filter((m) => !m.is_leader && !m.quiz_taken) : [];
  const noWishes = g.members.filter((m) => m.wish_count === 0);
  // The fake (demo) invite row only ever appears inside demo groups.
  const pendingInvites = (g.invites || []).filter((i) => !i.joined && (!i.demo || g.demo));
  const link = `${window.location.origin}/join/${g.invite_code}`;
  const enough = g.members.length >= g.min_members;
  const d = daysUntil(g.exchange_date);

  const remind = async (kind, target, label) => {
    const key = `${kind}:${target}`;
    setBusyKey(key);
    try {
      const r = await api.post(`/groups/${id}/remind`, { kind, target_id: target });
      toast.success(`Reminder emailed to ${r.data.to}.`);
      load();
    } catch (e) {
      if (e?.response?.status === 422) toast.info(errMsg(e));
      else toast.error(errMsg(e));
    } finally {
      setBusyKey("");
    }
  };

  const doDraw = async (force) => {
    setBusyKey("draw");
    try {
      await api.post(`/groups/${id}/draw`, { force });
      toast.success("Names drawn! Go and open your gift.");
      nav(`/groups/${id}/draw`);
    } catch (e) {
      toast.error(errMsg(e));
      load();
    } finally {
      setBusyKey("");
    }
  };

  const addInvites = async (e) => {
    e.preventDefault();
    const list = emails.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    const bad = list.filter((s) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s));
    if (!list.length) return toast.error("Add at least one email address.");
    if (bad.length) return toast.error(`These don't look like emails: ${bad.join(", ")}`);
    setBusyKey("invite");
    try {
      const r = await api.post(`/groups/${id}/invites`, { emails: list });
      const { added, already_member, emails_sent, emails_failed } = r.data;
      if (added.length) toast.success(`${plural(added.length, "invite")} added · ${emails_sent} emailed${emails_failed ? ` · ${emails_failed} failed` : ""}.`);
      if (already_member.length) toast.info(`Already in the group: ${already_member.join(", ")}`);
      if (!added.length && !already_member.length) toast.info("Those people are already invited.");
      setEmails("");
      load();
    } catch (e2) {
      toast.error(errMsg(e2));
    } finally {
      setBusyKey("");
    }
  };

  const removeInvite = async (inv) => {
    try {
      await api.delete(`/groups/${id}/invites/${inv.id}`);
      toast.success(`Removed ${inv.email}.`);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  const resetDemo = async () => {
    setBusyKey("reset");
    try {
      await api.post(`/groups/${id}/reset-demo`);
      toast.success("Demo reset. The draw, the quiz and everyone's wishlists are fresh.");
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusyKey("");
    }
  };

  const shareInvite = async () => {
    const text = `Join our Secret Santa "${g.name}" with code ${g.invite_code}: ${link}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Secret Santa invite", text, url: link }); return; } catch (e) { if (e?.name === "AbortError") return; }
    }
    if (await copyText(text)) toast.success("Invite message copied.");
  };

  const missingCopy = `${missingQuiz.length} ${missingQuiz.length === 1 ? "person hasn't" : "people haven't"} taken ${leader?.id === user.id ? "your" : (leader?.name ? `${leader.name}'s` : "the")} quiz. They'll go on the Good list, so their Santa can see their wishlist. Draw anyway?`;

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner flex flex-col gap-10">
        <header className="text-center" data-testid="group-header">
          <span className="label-mono text-[color:var(--gold-soft)]">{g.demo ? "Demo group · " : ""}{g.is_organiser ? "You’re the organiser" : "Secret Santa group"}</span>
          <h1 className="font-script m-0 text-[clamp(3.2rem,10vw,6rem)] font-normal leading-[1.05]" style={{ textShadow: "0 0 30px rgba(232,182,76,.35)" }} data-testid="group-name">{cleanHeading(g.name)}</h1>
          <p className="label-mono m-0 mt-2 text-[color:var(--cream-text)]" data-testid="group-meta">
            Budget {money(g.budget, g.currency)} · Exchange {niceDate(g.exchange_date)}{d != null && d >= 0 ? ` · ${d} days to go` : ""} · {plural(g.members.length, "stocking")}
          </p>
          {g.drawn && (
            <span className="closed-badge" data-testid="group-closed-badge">
              <Lock size={14} aria-hidden="true" /> Group closed · names drawn
            </span>
          )}
        </header>

        <Garland members={g.members} meId={user.id} />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* My status */}
          <section className="lace lace-quilt" data-testid="group-my-status">
            <span className="label-mono text-[color:var(--card-pine)]">Your to-do list</span>
            <h2 className="m-0 mt-1 text-2xl font-extrabold">Hi {user.name.split(" ")[0]}, here’s where you are</h2>
            <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {me?.is_leader ? (
                <li className="flex flex-wrap items-center justify-between gap-2" data-testid="group-leader-row">
                  <span>{quizPublished ? <><Check size={16} className="inline text-[color:var(--pine)]" aria-hidden="true" /> You’re the <b>Quizmaster</b> — you count as Good list.</> : "You haven’t written the quiz yet."}</span>
                  {!g.drawn && (
                    <Link to={`/groups/${id}/quiz/edit`} className={`btn ${quizPublished ? "btn-ghost" : "btn-red"} btn-sm`} data-testid="group-edit-quiz-link">
                      {quizPublished ? (quizLocked ? "View quiz" : "Edit quiz") : "Write the quiz"}
                    </Link>
                  )}
                </li>
              ) : !quizPublished ? (
                <li className="flex flex-wrap items-center justify-between gap-2" data-testid="group-waiting-quiz-row">
                  <span>The Quizmaster{leader ? ` (${leader.name})` : ""} hasn’t published the quiz yet.</span>
                </li>
              ) : (
                <li className="flex flex-wrap items-center justify-between gap-2">
                  <span>{me?.quiz_taken ? <><Check size={16} className="inline text-[color:var(--pine)]" aria-hidden="true" /> Quiz done: <b>{me.quiz_status === "good" ? "Good" : "Bad"} list</b> ({me.quiz_score}/{me.quiz_max})</> : `Take ${leader ? `${leader.name}'s` : "the"} quiz before the draw`}</span>
                  {!me?.quiz_taken && <Link to={`/groups/${id}/quiz`} className="btn btn-red btn-sm" data-testid="group-take-quiz-link">Take the quiz</Link>}
                </li>
              )}
              <li className="flex flex-wrap items-center justify-between gap-2">
                <span>{me?.wish_count ? <><Check size={16} className="inline text-[color:var(--pine)]" aria-hidden="true" /> {plural(me.wish_count, "wish", "wishes")} on your list</> : "Your wishlist is empty"}</span>
                <Link to="/wishlist" className="btn btn-ghost btn-sm" data-testid="group-wishlist-link">{me?.wish_count ? "Edit wishlist" : "Write wishlist"}</Link>
              </li>
              <li className="flex flex-wrap items-center justify-between gap-2">
                <span>{g.drawn ? "Names are drawn. Your gift is waiting." : g.is_organiser ? "Everyone’s in? Draw names from the Organiser’s desk below." : "Waiting for the organiser to draw names"}</span>
                {g.drawn && <Link to={`/groups/${id}/draw`} className="btn btn-red btn-sm" data-testid="group-open-gift-link"><Gift size={16} aria-hidden="true" /> Open your gift</Link>}
              </li>
            </ul>
            <Link to={`/groups/${id}/santas-list`} className="btn btn-pine btn-sm mt-5" data-testid="group-santas-list-link"><ScrollText size={16} aria-hidden="true" /> Santa’s list for this group</Link>
          </section>

          {/* Invite */}
          <section className={`lace lace-quilt${g.drawn ? " self-start" : ""}`} data-testid="group-invite-card">
            <span className="label-mono text-[color:var(--card-pine)]">Invite the team</span>
            <h2 className="m-0 mt-1 text-2xl font-extrabold" data-testid="group-invite-heading">{g.drawn ? "Group closed" : "Share the code"}</h2>
            {g.drawn ? (
              <p className="m-0 mt-3 italic" data-testid="group-closed-note">Names are drawn, so this group is closed to new joiners.</p>
            ) : (
              <>
                <p className="m-0 mt-4 select-all text-center font-mono text-[clamp(2.2rem,8vw,3rem)] tracking-[.3em] text-[color:var(--burgundy)]" data-testid="groups-invite-code-text">{g.invite_code}</p>
                <p className="m-0 mt-1 break-all text-center text-sm italic" data-testid="groups-invite-link">{link}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button className="btn btn-ghost btn-sm" onClick={async () => (await copyText(g.invite_code)) && toast.success("Code copied.")} data-testid="group-copy-code-button"><Copy size={15} aria-hidden="true" /> Copy code</button>
                  <button className="btn btn-ghost btn-sm" onClick={async () => (await copyText(link)) && toast.success("Invite link copied.")} data-testid="group-copy-link-button"><Link2 size={15} aria-hidden="true" /> Copy link</button>
                  <button className="btn btn-red btn-sm" onClick={shareInvite} data-testid="group-share-invite-button"><Share2 size={15} aria-hidden="true" /> Share</button>
                </div>
              </>
            )}
          </section>
        </div>

        {g.is_organiser && (
          <section className="lace lace-quilt" aria-labelledby="org-title" data-testid="group-organiser-panel">
            <span className="label-mono text-[color:var(--card-pine)]">Organiser’s desk</span>
            <h2 id="org-title" className="m-0 mt-1 text-3xl font-extrabold">The draw</h2>

            {g.drawn ? (
              <p className="mt-3 text-lg" data-testid="group-drawn-note">Names were drawn. Nobody, not even you, can see the full list. Everyone only sees who they're buying for.</p>
            ) : !enough ? (
              <p className="mt-3 text-lg" data-testid="group-need-members"><Lock size={16} className="inline" aria-hidden="true" /> You need at least {g.min_members} people to draw. Share the code above.</p>
            ) : !quizPublished ? (
              <div className="mt-3" data-testid="group-waiting-quiz">
                <button className="btn btn-red" disabled aria-disabled="true" data-testid="group-draw-button-locked"><Lock size={18} aria-hidden="true" /> Waiting for the quiz</button>
                <p className="m-0 mt-3 text-lg">
                  {me?.is_leader ? "Write and publish the quiz before you can draw names." : `Waiting for ${leader?.name || "the Quizmaster"} to publish the quiz.`}
                </p>
                {me?.is_leader && (
                  <Link to={`/groups/${id}/quiz/edit`} className="btn btn-red mt-3" data-testid="group-write-quiz-link">Write the quiz</Link>
                )}
              </div>
            ) : missingQuiz.length === 0 ? (
              <div className="mt-3">
                <p className="m-0 text-lg">Everyone has taken the quiz. The list is checked twice.</p>
                <button className="btn btn-red mt-4" onClick={() => setDlg("draw")} disabled={busyKey === "draw"} data-testid="group-draw-button"><Gift size={18} aria-hidden="true" /> {busyKey === "draw" ? "Shaking the hat…" : "Draw names"}</button>
              </div>
            ) : (
              <div className="mt-3">
                <button className="btn btn-red" disabled aria-disabled="true" data-testid="group-draw-button-locked"><Lock size={18} aria-hidden="true" /> Draw names</button>
                <p className="m-0 mt-3 text-lg">Locked until everyone takes the quiz. Still waiting on:</p>
                <ul className="m-0 mt-2 list-none p-0" data-testid="group-missing-quiz-list">
                  {missingQuiz.map((m) => (
                    <NudgeRow key={m.id} name={m.name} self={m.id === user.id} selfLabel="Take the quiz" note="hasn't taken the quiz" lastSent={g.last_reminders?.[`quiz:${m.id}`]}
                      onSend={() => (m.id === user.id ? nav(`/groups/${id}/quiz`) : remind("quiz", m.id))} busy={busyKey === `quiz:${m.id}`} testId={`missing-quiz-${m.id}`} />
                  ))}
                </ul>
                <button className="link-btn mt-3" onClick={() => setDlg("force")} data-testid="groups-draw-anyway-link">Draw anyway</button>
              </div>
            )}

            {noWishes.length > 0 && (
              <>
                <h3 className="m-0 mt-8 text-xl font-extrabold">Empty wishlists</h3>
                <ul className="m-0 mt-2 list-none p-0" data-testid="group-empty-wishlists">
                  {noWishes.map((m) => (
                    <NudgeRow key={m.id} name={m.name} self={m.id === user.id} selfLabel="Write wishlist" note="hasn’t written a wishlist" lastSent={g.last_reminders?.[`wishlist:${m.id}`]}
                      onSend={() => (m.id === user.id ? nav("/wishlist") : remind("wishlist", m.id))} busy={busyKey === `wishlist:${m.id}`} testId={`empty-wishlist-${m.id}`} />
                  ))}
                </ul>
              </>
            )}

            {!g.drawn && (
              <>
                <h3 className="m-0 mt-8 text-xl font-extrabold">Invite by email</h3>
                <form onSubmit={addInvites} className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <label htmlFor="inv-emails" className="sr-only">Email addresses</label>
                  <input id="inv-emails" className="ss-input" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="rohit@company.com, zoya@company.com" data-testid="group-invite-emails-input" />
                  <button className="btn btn-pine shrink-0" disabled={busyKey === "invite"} data-testid="group-invite-send-button"><Mail size={16} aria-hidden="true" /> {busyKey === "invite" ? "Sending…" : "Send invites"}</button>
                </form>
                <p className="m-0 mt-2 text-sm italic">Each person gets an email with the code. Separate addresses with commas.</p>
                {pendingInvites.length > 0 && (
                  <ul className="m-0 mt-3 list-none p-0" data-testid="group-pending-invites">
                    {pendingInvites.map((inv) => (
                      <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-solid border-[rgba(58,10,18,.12)] py-2.5 last:border-0" data-testid={`pending-invite-${inv.id}`}>
                        <span><b className="break-all">{inv.email}</b> <span className="italic">hasn’t joined yet</span>{inv.demo && <span className="label-mono ml-2">(demo)</span>}
                          {g.last_reminders?.[`join:${inv.id}`] && <span className="label-mono ml-2 text-[color:var(--card-pine)]">Nudged {ago(g.last_reminders[`join:${inv.id}`])}</span>}</span>
                        <span className="flex gap-2">
                          <button className="btn btn-pine btn-sm" onClick={() => remind("join", inv.id)} disabled={busyKey === `join:${inv.id}`} data-testid={`pending-invite-${inv.id}-remind-button`}><Mail size={15} aria-hidden="true" /> Send reminder</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => removeInvite(inv)} aria-label={`Remove invite for ${inv.email}`} data-testid={`pending-invite-${inv.id}-remove-button`}><Trash2 size={15} aria-hidden="true" /></button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {g.demo && (
              <div className="mt-8 rounded-xl border border-solid border-[rgba(58,10,18,.15)] p-4">
                <h3 className="m-0 text-xl font-extrabold">Demo controls</h3>
                <p className="m-0 mt-1">Clears the draw and puts everyone back the way they started, so you can film it all again.</p>
                <button className="btn btn-ghost btn-sm mt-3" onClick={() => setDlg("reset")} disabled={busyKey === "reset"} data-testid="groups-reset-demo-button"><RotateCcw size={15} aria-hidden="true" /> {busyKey === "reset" ? "Resetting…" : "Reset demo"}</button>
              </div>
            )}
          </section>
        )}
      </div>

      <Confirm open={dlg === "draw"} onOpenChange={(o) => !o && setDlg("")} title="Ready to draw names?" testId="draw-confirm-dialog"
        body="Once names are drawn nobody else can join, and nobody (not even you) will ever see the full list." confirmLabel="Draw names" onConfirm={() => doDraw(false)} />
      <Confirm open={dlg === "force"} onOpenChange={(o) => !o && setDlg("")} title="Draw without everyone?" testId="draw-anyway-dialog"
        body={missingCopy} confirmLabel="Draw anyway" onConfirm={() => doDraw(true)} />
      <Confirm open={dlg === "reset"} onOpenChange={(o) => !o && setDlg("")} title="Reset the demo?" testId="reset-demo-dialog"
        body="This clears the draw, restores the demo members' quizzes and wishlists, and removes anyone else who joined." confirmLabel="Reset demo" onConfirm={resetDemo} />
    </div>
  );
}
