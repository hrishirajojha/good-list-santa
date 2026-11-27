import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LogIn, Users } from "lucide-react";
import { HowItWorksGrid } from "@/components/HowItWorksTiles";
import { useAuth } from "@/context/AuthContext";
import { cleanHeading } from "@/lib/text";
import { SparkleHalo, SparkleSnowfall } from "@/components/Sparkles";

/**
 * Welcome page shown at /home — plain golden-bokeh page with normal header spacing.
 * Signed-in cards follow the Secret Santa journey: Groups → Wishlist → Judge.
 */
export default function Home() {
  const { user } = useAuth();
  const firstName = cleanHeading(user?.name?.split(" ")[0] || "");
  return (
    <div className="photo-bg photo-golden page welcome-page" data-testid="welcome-page">
      <SparkleSnowfall />
      <div className="page-inner welcome-inner">
        <header className="welcome-head">
          <SparkleHalo />
          <h1 className="m-0 text-center leading-none">
              <span className="font-script block text-[clamp(3rem,6.5vw,5.4rem)] text-[color:var(--cream-text)]" style={{ textShadow: "0 0 30px rgba(232,182,76,.3)" }}>
              {user ? `Welcome back, ${firstName}` : "Welcome in"}
            </span>
            <span className="mt-3 block text-[clamp(1.1rem,1.8vw,1.45rem)] font-normal italic text-[color:var(--gold-soft)]">
              {user ? "Pick where you’d like to start." : "Office Secret Santa, kept light and private."}
            </span>
          </h1>
        </header>

        {user ? (
          <div className="home-steps" data-testid="welcome-signed-in-cards">
            <Link to="/groups" className="choice lace lace-quilt" data-testid="home-groups-card">
              <span className="step-label">Step 1</span>
              <b>Start or join a group</b>
              <span>Invite the team with a code. Names are drawn automatically.</span>
              <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Open groups <ArrowRight size={18} /></span>
            </Link>
            <Link to="/wishlist" className="choice lace lace-sugar" data-testid="home-wishlist-card">
              <span className="step-label">Step 2</span>
              <b>My wishlist</b>
              <span>Drop hints so your Secret Santa doesn’t panic-buy a candle.</span>
              <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Write to Santa <ArrowRight size={18} /></span>
            </Link>
            <Link to="/judge" className="choice lace lace-berry" data-testid="home-judge-my-gift-card">
              <span className="step-label">Step 3 · After the exchange</span>
              <b>Judge my gift</b>
              <span>Tell Santa what you got. He’ll rate how much effort went into it.</span>
              <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Ask Santa <ArrowRight size={18} /></span>
            </Link>
          </div>
        ) : (
          <div className="welcome-cta" data-testid="welcome-signed-out-cta">
            <Link to="/signin?next=/groups" className="btn btn-red" data-testid="welcome-start-group-button">
              <Users size={18} /> Start a group
            </Link>
            <Link to="/signin" className="btn btn-ghost" data-testid="welcome-signin-button">
              <LogIn size={18} /> Sign in
            </Link>
          </div>
        )}

        <section aria-labelledby="how-title" data-testid="home-how-it-works">
          <div className="knit-divider" aria-hidden="true" />
          <h2 id="how-title" className="m-0 mb-2 text-center">
            <span className="font-script block text-[clamp(2.6rem,5.5vw,4.2rem)] font-normal text-[color:var(--cream-text)]">How it works</span>
          </h2>
          <p className="m-0 mb-10 text-center text-lg italic text-[color:var(--gold-soft)]">Four little things from Santa{"\u2019"}s desk.</p>
          <HowItWorksGrid />
        </section>

        <div className="knit-divider" aria-hidden="true" />
        <p className="m-0 text-center text-[.95rem] text-[color:var(--gold-soft)]">Office Secret Santa 2026</p>
      </div>
    </div>
  );
}
