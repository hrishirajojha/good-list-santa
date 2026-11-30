import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Crown } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { SantaMood, Spinner } from "@/components/Decor";
import { useAuth } from "@/context/AuthContext";

function Column({ title, items, kind, meId, testId, maxFallback }) {
  const border = kind === "good"
    ? "border-[color:var(--pine)] text-[color:var(--pine)]"
    : kind === "bad"
    ? "border-[color:var(--red)] text-[color:var(--red)]"
    : kind === "quizmaster"
    ? "border-[#6B4E0E] text-[#6B4E0E]"
    : "border-[color:var(--wine)]";
  const rule = kind === "good"
    ? "Your Santa shops from your wishlist."
    : kind === "bad"
    ? "Your Santa can give you anything they like. Your wishlist is still there if they’re feeling kind."
    : null;
  const moodForColumn = kind === "good" ? "good" : kind === "bad" ? "bad" : null;
  return (
    <div data-testid={testId}>
      <div className="flex items-end gap-3">
        {moodForColumn && (
          <SantaMood
            mood={moodForColumn}
            size={64}
            className="shrink-0"
            testId={`${testId}-santa`}
          />
        )}
        <h2 className={`m-0 flex-1 border-b-2 pb-2 text-2xl font-extrabold ${border}`}>{title}</h2>
      </div>
      {rule && <p className="m-0 mt-2 text-sm italic" data-testid={`${testId}-rule`}>{rule}</p>}
      {items.length === 0 ? (
        <p className="mt-3 italic">{kind === "pending" ? "Everyone’s been judged." : (kind === "quizmaster" ? "—" : "Nobody. Yet.")}</p>
      ) : (
        <ul className="m-0 mt-2 list-none p-0">
          {items.map((p) => (
            <li key={p.id} className="list-row" data-testid={`${testId}-row`}>
              <span className="font-serif-ss inline-flex items-center gap-2">
                {kind === "quizmaster" && <Crown size={14} aria-hidden="true" className="text-[#6B4E0E]" />}
                {p.id === meId ? `${p.name} (you)` : p.name}
              </span>
              <span className="dots" aria-hidden="true" />
              <span className="score">
                {kind === "pending" ? "not yet" : kind === "quizmaster" ? "Quizmaster" : `${p.score ?? "—"}/${p.max ?? maxFallback}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SantasList() {
  const { user } = useAuth();
  const { id: groupId } = useParams();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    setData(null);
    api.get(`/groups/${groupId}/santas-list`)
      .then((r) => setData(r.data))
      .catch((e) => { setErr(errMsg(e)); toast.error(errMsg(e)); });
  }, [groupId]);

  if (err) {
    return (
      <div className="photo-bg photo-velvet page">
        <div className="page-inner">
          <div className="lace lace-ribbons mx-auto max-w-lg text-center" data-testid="santas-list-error">
            <h1 className="font-script m-0 text-5xl text-[color:var(--cream-text)]">Scroll missing</h1>
            <p>{err}</p>
            <Link to="/groups" className="btn btn-red">Back to groups</Link>
          </div>
        </div>
      </div>
    );
  }
  if (!data) return <div className="photo-bg photo-velvet page"><Spinner light label="Unrolling the scroll…" /></div>;

  if (!data.quiz_published) {
    return (
      <div className="photo-bg photo-velvet page">
        <div className="page-inner">
          <div className="lace lace-ribbons mx-auto max-w-lg text-center" data-testid="santas-list-waiting">
            <span className="label-mono text-[color:var(--card-pine)]">{data.group.name}</span>
            <h1 className="font-script m-0 text-5xl text-[color:var(--cream-text)]">Nothing to check yet</h1>
            <p>The Quizmaster hasn’t published a quiz. Santa’s list appears once people start taking it.</p>
            <Link to={`/groups/${groupId}`} className="btn btn-red mt-4"><ArrowLeft size={16} aria-hidden="true" /> Back to the group</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="photo-bg photo-velvet page">
      <div className="page-inner">
        <div className="mb-4 flex items-center justify-between">
          <Link to={`/groups/${groupId}`} className="btn btn-ghost btn-sm"><ArrowLeft size={16} aria-hidden="true" /> Back to group</Link>
        </div>
        <div className="scroll-wrap" data-testid="santas-list-scroll">
          <div className="rod" aria-hidden="true" />
          <div className="parchment">
            <div className="text-center">
              <span className="label-mono">Official · {data.group.name}</span>
              <h1 className="font-script m-0 text-[clamp(3.4rem,10vw,5.6rem)] font-normal leading-[1.05] text-[color:var(--cream-text)]">Santa’s List</h1>
              <p className="m-0 italic">{data.pass_pct}% pass mark · {data.max} points on offer.</p>
            </div>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <Column title="Good list" items={data.good} kind="good" meId={user.id} testId="santas-list-good" maxFallback={data.max} />
              <Column title="Bad list" items={data.bad} kind="bad" meId={user.id} testId="santas-list-bad" maxFallback={data.max} />
            </div>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <Column title="Quizmaster" items={data.quizmaster} kind="quizmaster" meId={user.id} testId="santas-list-quizmaster" maxFallback={data.max} />
              <Column title="Not taken yet" items={(data.pending || []).filter((p) => !(data.quizmaster || []).some((q) => q.id === p.id))} kind="pending" meId={user.id} testId="santas-list-pending" maxFallback={data.max} />
            </div>
            <p className="font-script m-0 mt-10 text-right text-4xl text-[color:var(--cream-text)]">Checked twice. — Santa</p>
          </div>
          <div className="rod" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
