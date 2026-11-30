import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { CalendarDays, Users, Sparkles, Crown, Link2 } from "lucide-react";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, errMsg } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import { money, niceDate, plural, daysUntil } from "@/lib/format";
import { PageTitle, Spinner } from "@/components/Decor";

const CURRENCIES = [
  { code: "INR", label: "₹ Rupee" },
  { code: "USD", label: "$ Dollar" },
  { code: "GBP", label: "£ Pound" },
  { code: "EUR", label: "€ Euro" },
];

function CreateGroup({ onCreated }) {
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [date, setDate] = useState();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Give your group a name.");
    if (!(Number(budget) > 0)) return toast.error("Set a budget above zero. Santa insists.");
    if (!date) return toast.error("Pick the exchange date.");
    setBusy(true);
    try {
      const r = await api.post("/groups", { name: name.trim(), budget: Number(budget), currency, exchange_date: format(date, "yyyy-MM-dd") });
      toast.success(`${r.data.name} is ready. Invite code ${r.data.invite_code}.`);
      onCreated(r.data);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="lace lace-quilt" onSubmit={submit} data-testid="groups-create-form">
      <span className="label-mono text-[color:var(--card-pine)]">For the organiser</span>
      <h2 className="m-0 mt-1 text-3xl font-extrabold">Start a group</h2>
      <p className="m-0 mb-5 mt-1 italic">You’ll get an invite code and a link to share.</p>
      <label className="field-label" htmlFor="g-name">Group name</label>
      <input id="g-name" className="ss-input mb-4" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Finance Floor 3" maxLength={60} data-testid="groups-create-name-input" />
      <div className="mb-4 grid grid-cols-[minmax(0,1fr)_140px] gap-3">
        <div>
          <label className="field-label" htmlFor="g-budget">Budget</label>
          <input id="g-budget" className="ss-input" inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="1000" data-testid="groups-create-budget-input" />
        </div>
        <div>
          <span className="field-label" id="g-cur-label">Currency</span>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger className="ss-input h-12" aria-labelledby="g-cur-label" data-testid="groups-create-currency-select">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[color:var(--cream)] text-[color:var(--ink)]">
              {CURRENCIES.map((c) => (
                <SelectItem key={c.code} value={c.code} data-testid={`currency-option-${c.code}`}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <span className="field-label" id="g-date-label">Exchange date</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" className="ss-input mb-6 flex items-center gap-2 text-left" aria-labelledby="g-date-label" data-testid="groups-create-date-button">
            <CalendarDays size={18} aria-hidden="true" />
            {date ? format(date, "EEEE d MMMM yyyy") : <span className="italic text-[color:var(--placeholder)]">Pick the big day</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto bg-[color:var(--cream)] p-0 text-[color:var(--ink)]" align="start">
          <Calendar mode="single" selected={date} onSelect={(d) => { setDate(d); setOpen(false); }} disabled={(d) => d < new Date(new Date().setHours(0, 0, 0, 0))} initialFocus />
        </PopoverContent>
      </Popover>
      <button className="btn btn-red w-full" disabled={busy} data-testid="groups-create-submit-button">{busy ? "Hanging the garland…" : "Create group"}</button>
    </form>
  );
}

function JoinGroup() {
  const [code, setCode] = useState("");
  const nav = useNavigate();
  return (
    <form className="lace lace-quilt" onSubmit={(e) => { e.preventDefault(); if (code.trim().length < 4) return toast.error("Codes are six characters."); nav(`/join/${code.trim().toUpperCase()}`); }} data-testid="groups-join-form">
      <span className="label-mono text-[color:var(--card-pine)]">Got a code?</span>
      <h2 className="m-0 mt-1 text-3xl font-extrabold">Join a group</h2>
      <p className="m-0 mb-5 mt-1 italic">Your organiser has a six-character code.</p>
      <label className="field-label" htmlFor="j-code">Invite code</label>
      <input id="j-code" className="ss-input mb-5 text-center font-mono text-2xl uppercase tracking-[.3em]" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))} placeholder="ABC123" data-testid="groups-join-code-input" />
      <button className="btn btn-pine w-full" data-testid="groups-join-submit-button">Find my stocking</button>
    </form>
  );
}

export default function Groups() {
  const [groups, setGroups] = useState(null);
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const nav = useNavigate();
  const [params] = useSearchParams();
  const demoParam = params.get("demo") === "1";

  useEffect(() => {
    api.get("/groups")
      .then((r) => { setGroups(r.data.groups); setDemoUnlocked(!!r.data.demo_unlocked); })
      .catch((e) => { toast.error(errMsg(e)); setGroups([]); });
  }, []);

  // Opened with ?demo=1: show the demo card and remember it for this person's later visits.
  useEffect(() => {
    if (!demoParam) return;
    setDemoUnlocked(true);
    api.post("/demo/unlock").catch(() => {});
  }, [demoParam]);

  const realGroups = (groups || []).filter((g) => !g.demo);
  const demoGroups = (groups || []).filter((g) => g.demo);
  const showDemoCard = demoParam || demoUnlocked;

  const renderGroup = (g) => {
    const d = daysUntil(g.exchange_date);
    return (
      <li key={g.id}>
        <Link to={`/groups/${g.id}`} className="lace lace-quilt lace-compact block no-underline transition-transform hover:-translate-y-1" data-testid={`groups-item-${g.id}`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="label-mono text-[color:var(--card-pine)]">{g.demo ? "Demo group" : g.is_organiser ? "You organise this" : "Member"}</span>
              <h3 className="m-0 mt-1 text-2xl font-extrabold">{g.name}</h3>
            </div>
            <span className={`label-mono rounded-full px-3 py-1 ${g.drawn ? "bg-[color:var(--pine)] text-[color:var(--cream-text)]" : "bg-[color:var(--blush)] text-[color:var(--ink)]"}`}>{g.drawn ? "Drawn" : "Open"}</span>
          </div>
          <p className="m-0 mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[.98rem]">
            <span className="inline-flex items-center gap-1"><Users size={16} aria-hidden="true" /> {plural(g.member_count, "member")}</span>
            <span>Budget {money(g.budget, g.currency)}</span>
            <span>{niceDate(g.exchange_date)}{d != null && d >= 0 ? ` · ${d === 0 ? "today!" : `${d} days to go`}` : ""}</span>
          </p>
          {g.is_organiser && <span className="mt-2 inline-flex items-center gap-1 text-sm italic text-[color:var(--red)]"><Crown size={14} aria-hidden="true" /> Organiser tools inside</span>}
        </Link>
      </li>
    );
  };

  const openDemo = async () => {
    setDemoBusy(true);
    try {
      const r = await api.post("/demo");
      nav(`/groups/${r.data.id}`);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner">
        <PageTitle script="Your groups" plain="Every office has one. Some have three." testId="groups-title" />
        {groups === null ? (
          <Spinner />
        ) : realGroups.length === 0 ? (
          <p className="mb-10 text-center text-lg italic text-[color:var(--gold-soft)]" data-testid="groups-empty">{showDemoCard ? "No groups yet. Start one, join one, or try the demo below." : "No groups yet. Start one or join one."}</p>
        ) : (
          <ul className="m-0 mb-12 grid list-none gap-7 p-0 md:grid-cols-2" data-testid="groups-list">
            {realGroups.map(renderGroup)}
          </ul>
        )}
        {demoGroups.length > 0 && (
          <section className="mb-12" aria-labelledby="groups-demo-heading" data-testid="groups-demo-section">
            <h2 id="groups-demo-heading" className="groups-demo-heading" data-testid="groups-demo-heading">Demo</h2>
            <ul className="m-0 grid list-none gap-7 p-0 md:grid-cols-2" data-testid="groups-demo-list">
              {demoGroups.map(renderGroup)}
            </ul>
          </section>
        )}
        <div className="grid gap-8 md:grid-cols-2">
          <CreateGroup onCreated={(g) => nav(`/groups/${g.id}`)} />
          <div className="flex flex-col gap-8">
            <JoinGroup />
            {showDemoCard && (
            <div className="lace lace-quilt" data-testid="groups-demo-card">
              <span className="label-mono text-[color:var(--card-pine)]" data-testid="groups-demo-label">Demo mode</span>
              <h2 className="m-0 mt-1 flex items-center gap-2 text-2xl font-extrabold"><Sparkles size={20} aria-hidden="true" /> Try the Design Team</h2>
              <p className="m-0 mt-2">A ready-made group of 8 (you, Ananya, Rohit, Meera, Kabir, Zoya, Arjun and Priya) with wishlists and quiz results filled in. Perfect for a walkthrough.</p>
              <div className="mt-4 flex flex-wrap gap-3">
              <button className="btn btn-cream" onClick={openDemo} disabled={demoBusy} data-testid="groups-open-demo-button">{demoBusy ? "Setting the table…" : "Open the demo group"}</button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={async () => ((await copyText(`${window.location.origin}/groups?demo=1`))
                  ? toast.success("Demo link copied. Share it with colleagues.")
                  : toast.error("Couldn't copy the link."))}
                data-testid="groups-copy-demo-link-button"
              >
                <Link2 size={16} aria-hidden="true" /> Copy demo link
              </button>
              </div>
            </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
