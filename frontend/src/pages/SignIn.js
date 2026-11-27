import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { SantaFrame } from "@/components/Decor";
import { useAuth } from "@/context/AuthContext";
import { errMsg } from "@/lib/api";

export default function SignIn() {
  const { signIn, user } = useAuth();
  const [params] = useSearchParams();
  const next = params.get("next") || "/groups";
  const nav = useNavigate();
  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return toast.error("Santa needs both your name and email.");
    setBusy(true);
    try {
      const u = await signIn(name.trim(), email.trim());
      toast.success(`Ho ho, hello ${u.name.split(" ")[0]}!`);
      nav(next.startsWith("/") ? next : "/groups", { replace: true });
    } catch (err) {
      toast.error(errMsg(err, "Couldn't sign you in. Check the email looks right."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="photo-bg photo-golden page flex items-center">
      <div className="page-inner grid w-full items-center gap-10 md:grid-cols-[auto_minmax(0,460px)] md:justify-center">
        <SantaFrame says="Name and email. That’s it. I already know if you’ve been good." plaque="Front Desk" />
        <form className="lace lace-berry" onSubmit={submit} data-testid="signin-form">
          <span className="label-mono text-[color:var(--card-pine)]">Sign in · No passwords</span>
          <h1 className="font-script m-0 mt-1 text-6xl font-normal leading-tight text-[color:var(--cream-text)]">Who’s there?</h1>
          <p className="m-0 mb-6 mt-1 italic">Use your work email so your group can find you.</p>
          <label className="field-label" htmlFor="si-name">Your name</label>
          <input id="si-name" className="ss-input mb-4" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Meera Iyer" autoComplete="name" maxLength={60} data-testid="auth-name-input" />
          <label className="field-label" htmlFor="si-email">Work email</label>
          <input id="si-email" type="email" className="ss-input mb-6" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="meera@company.com" autoComplete="email" data-testid="auth-email-input" />
          <button className="btn btn-red w-full" disabled={busy} data-testid="auth-submit-button">{busy ? "Checking the list…" : "Come on in"}</button>
        </form>
      </div>
    </div>
  );
}
