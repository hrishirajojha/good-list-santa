import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Shuffle, ScrollText, Gavel, ArrowRight } from "lucide-react";
import Intro from "@/components/Intro";
import { Header, Footer } from "@/components/Chrome";
import { SantaFrame } from "@/components/Decor";
import { useAuth } from "@/context/AuthContext";

const STAMPS = [
  { n: "01", title: "Draw names", text: "Start a group, share the code, and the organiser draws. You only ever see your own match.", icon: Shuffle, pic: "tx-tartan", tint: "rgba(31,74,51,.55)", value: "1st", id: "draw" },
  { n: "02", title: "Share wishlists", text: "Drop hints so your Santa doesn’t panic-buy a candle. Good-listers’ wishes must be honoured.", icon: ScrollText, pic: "tx-gingham", tint: "rgba(196,30,58,.55)", value: "2nd", id: "wishlists" },
  { n: "03", title: "Get the verdict", text: "Unwrapped something questionable? Santa scores the effort out of ten. Brutally. Kindly.", icon: Gavel, pic: "tx-velvet", tint: "rgba(90,11,22,.35)", value: "10/10", id: "verdict" },
];

function Home() {
  const { user } = useAuth();
  return (
    <main className="home" id="home" data-testid="home-section">
      <div className="home-inner">
        <h2 className="m-0 text-center leading-none">
          <span className="font-script block text-[clamp(3.4rem,7vw,6rem)] text-[color:var(--cream)]" style={{ textShadow: "0 0 30px rgba(232,182,76,.35)" }}>
            {user ? `Welcome back, ${user.name.split(" ")[0]}` : "Welcome in"}
          </span>
          <span className="mt-3 block text-[clamp(1.2rem,2vw,1.6rem)] font-normal italic text-[color:var(--gold-soft)]">Pick where you’d like to start.</span>
        </h2>

        <div className="grid gap-7 md:grid-cols-3">
          <Link to="/judge" className="choice lace lace-red" data-testid="home-judge-my-gift-card">
            <span className="label-mono text-[color:var(--cream)]">The main event</span>
            <b>Judge my gift</b>
            <span>Tell Santa what you got. He’ll rate how much effort went into it.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold">Ask Santa <ArrowRight size={18} /></span>
          </Link>
          <Link to="/groups" className="choice lace" data-testid="home-groups-card">
            <span className="label-mono text-[color:var(--pine)]">For organisers &amp; elves</span>
            <b>Start or join a group</b>
            <span>Invite the team with a code. Names are drawn automatically.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Open groups <ArrowRight size={18} /></span>
          </Link>
          <Link to="/wishlist" className="choice lace" data-testid="home-wishlist-card">
            <span className="label-mono text-[color:var(--pine)]">Strictly confidential</span>
            <b>My wishlist</b>
            <span>Drop hints so your Secret Santa doesn’t panic-buy a candle.</span>
            <span className="mt-auto inline-flex items-center gap-2 font-bold text-[color:var(--red)]">Write to Santa <ArrowRight size={18} /></span>
          </Link>
        </div>

        <div className="quilt-divider -mx-[18px] rounded-sm" aria-hidden="true" />

        <section aria-labelledby="how-title" data-testid="home-how-it-works">
          <h2 id="how-title" className="m-0 mb-2 text-center">
            <span className="font-script block text-[clamp(2.8rem,6vw,4.6rem)] font-normal text-[color:var(--cream)]">How it works</span>
          </h2>
          <p className="m-0 mb-10 text-center text-lg italic text-[color:var(--gold-soft)]">Three stamps. First class to the North Pole.</p>
          <div className="grid gap-8 md:grid-cols-3">
            {STAMPS.map((s, i) => (
              <div key={s.id} className="stamp-wrap" style={{ transform: `rotate(${[-1.4, 0.8, -0.6][i]}deg)` }}>
                <article className="stamp" data-testid={`home-stamp-${s.id}`}>
                  <div className="inner">
                    <div className={`pic ${s.pic}`}>
                      <div className="absolute inset-0" style={{ background: s.tint }} />
                      <s.icon aria-hidden="true" className="relative" />
                      <span className="value">{s.value}</span>
                    </div>
                    <span className="label-mono">No. {s.n} · Santa Post</span>
                    <h3 className="m-0 text-2xl font-extrabold">{s.title}</h3>
                    <p className="m-0 pr-10 leading-relaxed">{s.text}</p>
                  </div>
                  <span className="postmark" aria-hidden="true">NORTH<br />POLE<br />DEC</span>
                </article>
              </div>
            ))}
          </div>
        </section>

        <section className="grid items-center gap-8 md:grid-cols-[auto_1fr]" aria-label="Santa's list">
          <SantaFrame says="I’ve made a list. Six questions decide which side you’re on." size="sm" plaque="Head Judge" />
          <div className="lace">
            <span className="label-mono text-[color:var(--pine)]">Before the draw</span>
            <h3 className="m-0 mt-2 text-3xl font-extrabold">Good list or Bad list?</h3>
            <p className="m-0 mt-3 text-lg leading-relaxed">Every member takes Santa’s six-question quiz about their office year. Good-listers get their wishlist honoured. Bad-listers get… a single festive sock, possibly.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/quiz" className="btn btn-red" data-testid="home-quiz-link">Take Santa’s quiz</Link>
              <Link to="/santas-list" className="btn btn-ghost" data-testid="home-santas-list-link">See Santa’s list</Link>
            </div>
          </div>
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
