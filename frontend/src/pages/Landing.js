import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Intro from "@/components/Intro";
import { Header, Footer } from "@/components/Chrome";
import { HowItWorksGrid } from "@/components/HowItWorksTiles";
import { useAuth } from "@/context/AuthContext";

function Home() {
  const { user } = useAuth();
  return (
    <main className="home" id="home" data-testid="home-section">
      <div className="home-inner">
        <h2 className="m-0 text-center leading-none">
          <span className="font-script block text-[clamp(3.4rem,7vw,6rem)] text-[color:var(--cream-text)]" style={{ textShadow: "0 0 30px rgba(232,182,76,.35)" }}>
            {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Welcome in"}
          </span>
          <span className="mt-3 block text-[clamp(1.2rem,2vw,1.6rem)] font-normal italic text-[color:var(--gold-soft)]">Pick where you’d like to start.</span>
        </h2>

        <div className="grid gap-7 md:grid-cols-3">
          <Link to="/judge" className="choice lace lace-red" data-testid="home-judge-my-gift-card">
            <span className="label-mono text-[color:var(--cream-text)]">The main event</span>
            <b>Judge my gift</b>
            <span>Tell Santa what you got. He’ll rate how much effort went into it.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold">Ask Santa <ArrowRight size={18} /></span>
          </Link>
          <Link to="/groups" className="choice lace" data-testid="home-groups-card">
            <span className="label-mono text-[color:var(--card-pine)]">For organisers &amp; elves</span>
            <b>Start or join a group</b>
            <span>Invite the team with a code. Names are drawn automatically.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Open groups <ArrowRight size={18} /></span>
          </Link>
          <Link to="/wishlist" className="choice lace" data-testid="home-wishlist-card">
            <span className="label-mono text-[color:var(--card-pine)]">Strictly confidential</span>
            <b>My wishlist</b>
            <span>Drop hints so your Secret Santa doesn’t panic-buy a candle.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Write to Santa <ArrowRight size={18} /></span>
          </Link>
        </div>

        <div className="quilt-divider -mx-[18px] rounded-sm" aria-hidden="true" />

        <section aria-labelledby="how-title" data-testid="home-how-it-works">
          <h2 id="how-title" className="m-0 mb-2 text-center">
            <span className="font-script block text-[clamp(2.8rem,6vw,4.6rem)] font-normal text-[color:var(--cream-text)]">How it works</span>
          </h2>
          <p className="m-0 mb-10 text-center text-lg italic text-[color:var(--gold-soft)]">Four little things from Santa’s desk.</p>
          <HowItWorksGrid />
        </section>

        <p className="m-0 text-center text-[.95rem] text-[color:var(--gold-soft)]">Office Secret Santa 2026</p>
      </div>
    </main>
  );
}

export default function Landing() {
  const [past, setPast] = useState(false);
  return (
    <>
      <div inert={!past ? true : undefined} aria-hidden={!past}>
        <Header floating hidden={!past} />
      </div>
      <Intro onPast={setPast} />
      <Home />
      <Footer />
    </>
  );
}
