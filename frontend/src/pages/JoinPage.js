import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api, errMsg } from "@/lib/api";
import { cleanHeading } from "@/lib/text";
import { money, niceDate, plural } from "@/lib/format";
import { useAuth } from "@/context/AuthContext";
import { SantaFrame, Spinner } from "@/components/Decor";

export default function JoinPage() {
  const { code } = useParams();
  const { user, ready } = useAuth();
  const nav = useNavigate();
  const [g, setG] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/groups/code/${code}`).then((r) => setG(r.data)).catch((e) => setErr(errMsg(e)));
  }, [code]);

  const join = async () => {
    if (!user) return nav(`/signin?next=${encodeURIComponent(`/join/${code}`)}`);
    setBusy(true);
    try {
      const r = await api.post("/groups/join", { code });
      toast.success(r.data.already ? "You're already in. Welcome back." : `You're in! A stocking has been hung for you.`);
      nav(`/groups/${r.data.group_id}`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner grid items-center gap-10 md:grid-cols-[auto_minmax(0,520px)] md:justify-center">
        <SantaFrame says={err ? "Hmm. That code isn’t on my list." : "Someone saved you a stocking."} plaque="Doorman" />
        <div className="lace lace-quilt" data-testid="join-card">
          {!g && !err && <Spinner light label="Finding the group…" />}
          {err && (
            <>
              <h1 className="m-0 text-3xl font-extrabold">No such group</h1>
              <p className="mt-3">{err}</p>
              <Link to="/groups" className="btn btn-red mt-4" data-testid="join-back-link">Enter a code instead</Link>
            </>
          )}
          {g && (
            <>
              <span className="label-mono text-[color:var(--card-pine)]">You’re invited · Code {code.toUpperCase()}</span>
              <h1 className="font-script m-0 mt-1 text-6xl font-normal leading-tight text-[color:var(--cream-text)]" data-testid="join-group-name">{cleanHeading(g.name)}</h1>
              <p className="m-0 mt-2 text-lg">Organised by <b>{g.organiser_name}</b> · {plural(g.member_count, "stocking")} hung so far</p>
              <p className="label-mono mt-3">Budget {money(g.budget, g.currency)} · Exchange {niceDate(g.exchange_date)}</p>
              {g.drawn ? (
                <p className="mt-5 italic">Names have already been drawn for this group, so it’s closed to new joiners.</p>
              ) : (
                <button className="btn btn-red mt-6 w-full" onClick={join} disabled={busy || !ready} data-testid="join-confirm-button">
                  {user ? (busy ? "Hanging your stocking…" : `Join as ${user.name}`) : "Sign in to join"}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
