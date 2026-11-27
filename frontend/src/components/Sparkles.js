import React from "react";

/* Same four-point gold star used on the intro title. */
const STAR = "M12 0l1.8 8.2 8.2 1.8-8.2 1.8L12 24l-1.8-10.2L2 12l8.2-1.8z";

const Star = ({ size }) => (
  <svg className="sparkle-star" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d={STAR} />
  </svg>
);

/* Twinkling stars pinned around a heading block. Parent must be position: relative. */
const HALO = [
  { l: "8%", t: "6%", s: 16, d: 2.4, dl: 0.0 },
  { l: "20%", t: "64%", s: 10, d: 2.0, dl: 0.7 },
  { l: "34%", t: "-6%", s: 12, d: 2.9, dl: 1.3 },
  { l: "64%", t: "-2%", s: 14, d: 2.2, dl: 0.4 },
  { l: "80%", t: "58%", s: 11, d: 2.7, dl: 1.6 },
  { l: "91%", t: "12%", s: 17, d: 3.1, dl: 0.9 },
];

export const SparkleHalo = ({ testId = "sparkle-halo" }) => (
  <span className="sparkle-halo" aria-hidden="true" data-testid={testId}>
    {HALO.map((p, i) => (
      <span
        key={i}
        className="sparkle-twinkle"
        style={{ left: p.l, top: p.t, animationDuration: `${p.d}s`, animationDelay: `${p.dl}s` }}
      >
        <Star size={p.s} />
      </span>
    ))}
  </span>
);

/* A light snowfall of gold stars drifting down the viewport behind the content. */
const FALL = [
  { l: 6, s: 10, d: 16, dl: 0, sw: 18 },
  { l: 17, s: 14, d: 21, dl: 6, sw: -22 },
  { l: 29, s: 9, d: 18, dl: 11, sw: 14 },
  { l: 43, s: 12, d: 23, dl: 3, sw: -16 },
  { l: 58, s: 10, d: 19, dl: 9, sw: 20 },
  { l: 71, s: 15, d: 24, dl: 1, sw: -18 },
  { l: 84, s: 9, d: 17, dl: 13, sw: 16 },
  { l: 94, s: 12, d: 22, dl: 7, sw: -14 },
];

export const SparkleSnowfall = ({ testId = "sparkle-snowfall" }) => (
  <div className="sparkle-snowfall" aria-hidden="true" data-testid={testId}>
    {FALL.map((p, i) => (
      <span
        key={i}
        className="sparkle-drop"
        style={{ left: `${p.l}%`, "--sway": `${p.sw}px`, animationDuration: `${p.d}s`, animationDelay: `-${p.dl}s` }}
      >
        <span className="sparkle-twinkle" style={{ animationDuration: `${2 + (i % 4) * 0.4}s`, animationDelay: `${(i * 0.37) % 2}s` }}>
          <Star size={p.s} />
        </span>
      </span>
    ))}
  </div>
);
