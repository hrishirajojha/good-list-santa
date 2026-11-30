import React, { useEffect, useRef, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const MOODS = ["good", "meh", "bad"];
const MOOD_ALT = {
  good: "Santa, pleased",
  meh: "Santa, judging",
  bad: "Santa, disappointed",
};
// Base paths — <picture> will choose webp first, then png. On narrow screens
// the browser picks the -small.webp via media attribute.
const moodUrl = (mood, variant) => {
  const base = `/santa-moods/santa-${mood}`;
  if (variant === "small-webp") return `${base}-small.webp`;
  if (variant === "webp") return `${base}.webp`;
  return `${base}.png`;
};

// Preload all three moods (both normal and -small webp) once, globally.
let _preloadedMoods = false;
function preloadMoods() {
  if (_preloadedMoods || typeof window === "undefined") return;
  _preloadedMoods = true;
  for (const m of MOODS) {
    for (const v of ["webp", "small-webp", "png"]) {
      const i = new Image();
      i.src = moodUrl(m, v);
    }
  }
}

/** Santa portrait layer — renders one <picture> per mood and crossfades opacity.
 *  The media query swaps -small.webp into use under 600px wide.
 */
function SantaMoodLayer({ mood, reduceMotion }) {
  return (
    <>
      {MOODS.map((m) => {
        const active = m === mood;
        const style = reduceMotion
          ? { opacity: active ? 1 : 0, transition: "none" }
          : { opacity: active ? 1 : 0, transition: "opacity 0.4s ease" };
        return (
          <picture key={m} className="santa-layer" style={style} aria-hidden={active ? undefined : true}>
            <source media="(max-width: 599px)" srcSet={moodUrl(m, "small-webp")} type="image/webp" />
            <source srcSet={moodUrl(m, "webp")} type="image/webp" />
            <img
              src={moodUrl(m, "png")}
              alt={active ? MOOD_ALT[m] : ""}
              draggable="false"
              loading="eager"
              decoding="async"
            />
          </picture>
        );
      })}
    </>
  );
}

/** Santa in a gold-bordered velvet frame with a warm glow and an italic speech bubble.
 *  `mood` is one of "good" | "meh" | "bad" (defaults to "meh" — he's always judging).
 *  When the mood changes on the same screen, the two images crossfade over 0.4s
 *  (instant swap under prefers-reduced-motion).
 */
export function SantaFrame({ says, mood = "meh", size = "md", plaque = "The Judge", bubble = "above", className = "", testId = "santa-frame" }) {
  const [bounceKey, setBounceKey] = useState(0);
  const reduceRef = useRef(false);
  const safeMood = MOODS.includes(mood) ? mood : "meh";
  useEffect(() => {
    if (typeof window !== "undefined") {
      reduceRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    preloadMoods();
  }, []);
  useEffect(() => { setBounceKey((k) => k + 1); }, [says]);

  const width = size === "sm" ? "w-[150px]" : size === "lg" ? "w-[min(320px,78vw)]" : "w-[min(240px,62vw)]";
  const Bubble = says ? (
    <p key={`b-${bounceKey}`} className={`speech speech-pop ${bubble === "side" ? "tail-left" : "tail-down"} max-w-[300px]`} aria-live="polite" data-testid={`${testId}-speech`}>
      {says}
    </p>
  ) : null;
  return (
    <div className={`flex ${bubble === "side" ? "flex-row items-center gap-5" : "flex-col items-center gap-4"} ${className}`} data-testid={testId}>
      {bubble !== "side" && Bubble}
      <div key={`f-${bounceKey}`} className={`santa-frame bounce ${width} shrink-0`} data-mood={safeMood}>
        <div className="inner">
          <SantaMoodLayer mood={safeMood} reduceMotion={reduceRef.current} />
        </div>
        {plaque && <span className="plaque">{plaque}</span>}
      </div>
      {bubble === "side" && Bubble}
    </div>
  );
}

/** Small Santa portrait with no frame — used for the reveal card corner and the
 *  Santa's-list column headers. Mood is required.
 */
export function SantaMood({ mood = "meh", size = 72, className = "", testId }) {
  const reduceRef = useRef(false);
  const safeMood = MOODS.includes(mood) ? mood : "meh";
  useEffect(() => {
    if (typeof window !== "undefined") {
      reduceRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    preloadMoods();
  }, []);
  return (
    <div
      className={`santa-mood ${className}`}
      data-mood={safeMood}
      style={{ width: size, height: Math.round(size * 1.25) }}
      data-testid={testId}
    >
      <SantaMoodLayer mood={safeMood} reduceMotion={reduceRef.current} />
    </div>
  );
}

export function CandyBar({ score, max = 10, testId = "score-progress" }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(Math.max(4, (score / max) * 100)), 60);
    return () => clearTimeout(t);
  }, [score, max]);
  return (
    <div className="candybar" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={score} aria-label={`Effort score ${score} out of ${max}`} data-testid={testId}>
      <i style={{ width: `${w}%` }} />
    </div>
  );
}

export function WaxSeal({ status, score, max = 12, mini = false, animate = false, testId = "wax-seal" }) {
  const good = status === "good";
  return (
    <div className={`seal ${good ? "good" : "bad"} ${mini ? "mini" : ""} ${animate ? "seal-pop" : ""}`} data-testid={testId} role="img" aria-label={`${good ? "Good" : "Bad"} list${score != null ? `, ${score} out of ${max}` : ""}`}>
      <svg className="ribbons" viewBox="0 0 120 70" aria-hidden="true">
        <path d="M40 0 L20 70 L34 60 L44 70 L58 6Z" fill={good ? "#173a28" : "#8e1428"} />
        <path d="M80 0 L100 70 L86 60 L76 70 L62 6Z" fill={good ? "#255c3f" : "#a9182f"} />
      </svg>
      <div className="wax" />
      <div className="ring" />
      <div className="txt" aria-hidden="true">
        <b className="candy-text">{good ? "Good" : "Bad"}</b>
        <b className="candy-text">list</b>
        {score != null && <span>{score}/{max}</span>}
      </div>
    </div>
  );
}

const STOCKING_COLOURS = [
  { base: "#C41E3A", tex: "/textures/velvet-burgundy.png" },
  { base: "#1F4A33", tex: "/textures/velvet-green.png" },
  { base: "#7a1020", tex: "/textures/velvet-burgundy.png" },
];

export function Stocking({ member, index, isYou }) {
  const c = STOCKING_COLOURS[index % STOCKING_COLOURS.length];
  const pid = `vel-${index}`;
  const fullName = String(member.name || "").trim();
  const shortName = isYou ? "You" : (fullName.split(/\s+/)[0] || fullName);
  return (
    <li className="stocking-item" data-testid="group-member-stocking">
      <Popover>
      <PopoverTrigger asChild>
      <button
        type="button"
        className="stocking-btn"
        title={fullName}
        aria-label={`${fullName}${isYou ? " (you)" : ""}. Show full name`}
        data-testid={`stocking-button-${index}`}
      >
      <svg className="swag" viewBox="0 0 96 26" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 4 Q48 26 96 4" stroke="#E8B64C" strokeWidth="3" fill="none" />
        <path d="M0 4 Q48 26 96 4" stroke="#fff1c4" strokeWidth="1" strokeDasharray="2 6" fill="none" />
        <circle cx="48" cy="15" r="3.4" fill="#E8B64C" />
      </svg>
      <div className="hang" style={{ marginTop: -12 }}>
        <svg width="84" height="124" viewBox="0 0 100 148" aria-hidden="true">
          <defs>
            <pattern id={pid} patternUnits="userSpaceOnUse" width="120" height="120">
              <image href={c.tex} width="120" height="120" opacity="0.55" />
            </pattern>
            <linearGradient id={`${pid}-sh`} x1="0" x2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".18" />
              <stop offset=".5" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity=".25" />
            </linearGradient>
          </defs>
          <line x1="50" y1="0" x2="50" y2="14" stroke="#E8B64C" strokeWidth="2" />
          <path d="M22 36 L22 96 Q22 126 50 130 L76 136 Q98 140 98 116 Q98 98 80 94 L74 92 L74 36 Z" fill={c.base} />
          <path d="M22 36 L22 96 Q22 126 50 130 L76 136 Q98 140 98 116 Q98 98 80 94 L74 92 L74 36 Z" fill={`url(#${pid})`} style={{ mixBlendMode: "multiply" }} />
          <path d="M22 36 L22 96 Q22 126 50 130 L76 136 Q98 140 98 116 Q98 98 80 94 L74 92 L74 36 Z" fill={`url(#${pid}-sh)`} />
          <path d="M70 132 Q90 138 96 118" stroke="#FBF4EA" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".9" />
          <rect x="14" y="12" width="68" height="30" rx="9" fill="#FBF4EA" />
          {[...Array(7)].map((_, i) => (
            <circle key={i} cx={19 + i * 9.6} cy="42" r="4.6" fill="#FBF4EA" />
          ))}
          <rect x="18" y="16" width="60" height="22" rx="6" fill="none" stroke="#3A0A12" strokeOpacity=".35" strokeDasharray="3 3" />
          <text x="48" y="33" textAnchor="middle" fontFamily="Averia Serif, Georgia, serif" fontSize="15" fontWeight="700" letterSpacing="0" fill="#3A0A12">
            {member.initials}
          </text>
        </svg>
      </div>
      <span className="stocking-name" data-testid={`stocking-name-${index}`}>{shortName}</span>
      <span className="stocking-tag">{member.role === "organiser" ? "Organiser" : member.quiz_taken ? "Quiz done" : "No quiz yet"}</span>
      </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" sideOffset={6} collisionPadding={12} className="stocking-pop" data-testid={`stocking-fullname-${index}`}>
        <span className="stocking-pop-name">{fullName}{isYou ? " (you)" : ""}</span>
      </PopoverContent>
      </Popover>
    </li>
  );
}

export function Garland({ members, meId }) {
  return (
    <ul className="garland m-0 list-none p-0" aria-label="Group members" data-testid="group-stockings">
      {members.map((m, i) => (
        <Stocking key={m.id} member={m} index={i} isYou={m.id === meId} />
      ))}
    </ul>
  );
}

export function Bow({ colour = "#C41E3A", knot = "#E8B64C" }) {
  return (
    <svg className="bow" viewBox="0 0 64 40" aria-hidden="true">
      <path d="M32 26 C18 6 2 6 4 18 C6 30 22 30 32 26Z" fill={colour} stroke="rgba(0,0,0,.25)" strokeWidth="1" />
      <path d="M32 26 C46 6 62 6 60 18 C58 30 42 30 32 26Z" fill={colour} stroke="rgba(0,0,0,.25)" strokeWidth="1" />
      <path d="M30 28 L22 40 M34 28 L42 40" stroke={colour} strokeWidth="5" strokeLinecap="round" />
      <path d="M12 14 C18 12 24 16 28 22" stroke="rgba(255,255,255,.35)" strokeWidth="2" fill="none" />
      <circle cx="32" cy="25" r="6" fill={knot} stroke="rgba(0,0,0,.25)" />
    </svg>
  );
}

export function Ornaments({ total, current, answered }) {
  return (
    <div className="ornaments" aria-hidden="true" data-testid="quiz-ornament-progress">
      {[...Array(total)].map((_, i) => (
        <span key={i} className={`ornament ${i === current ? "current" : answered[i] != null ? "done" : ""}`}>
          <span className="str" />
          <span className="cap" />
          <span className="ball" />
        </span>
      ))}
    </div>
  );
}

export function PageTitle({ script, plain, light = false, testId }) {
  return (
    <div className="mb-8 text-center" data-testid={testId}>
      <h1 className={`font-script m-0 text-[clamp(3rem,9vw,5.4rem)] leading-[1.05] ${light ? "text-[color:var(--festive-red)]" : "text-[color:var(--cream-text)]"}`} style={light ? {} : { textShadow: "0 0 30px rgba(232,182,76,.35)" }}>
        {script}
      </h1>
      {plain && <p className={`m-0 mt-2 text-lg italic ${light ? "text-[color:var(--ink)]" : "text-[color:var(--gold-soft)]"}`}>{plain}</p>}
    </div>
  );
}

export function Spinner({ label = "Loading…", light = false }) {
  return (
    <div className={`flex flex-col items-center gap-3 py-16 italic ${light ? "text-[color:var(--ink)]" : "text-[color:var(--gold-soft)]"}`} role="status" data-testid="loading-indicator">
      <svg className="spin-slow" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <circle cx="17" cy="17" r="14" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" fill="none" />
        <path d="M17 3 A14 14 0 0 1 31 17" stroke="#E8B64C" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
      {label}
    </div>
  );
}
