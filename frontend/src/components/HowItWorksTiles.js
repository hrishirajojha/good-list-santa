import React from "react";
import { Link } from "react-router-dom";

/**
 * Four animated tiles that replace the postage stamps.
 * Each whole tile is a link with a visible keyboard focus ring.
 * Backgrounds come from /patterns, tiled seamlessly (no visible joins).
 */

export const TILES = {
  draw: {
    key: "draw",
    to: "/groups",
    title: "Draw names",
    text: "Start a group and share the code. When the organiser runs the draw, you only ever see your own match.",
    bgClass: "bg-quilt",
  },
  wishlists: {
    key: "wishlists",
    to: "/wishlist",
    title: "Share wishlists",
    text: "Drop hints so your Santa doesn’t panic-buy a candle. Good-listers’ wishes must be honoured.",
    bgClass: "bg-sugar",
  },
  verdict: {
    key: "verdict",
    to: "/judge",
    title: "Get the verdict",
    text: "Unwrapped something questionable? Describe it, and Santa scores the effort out of ten.",
    bgClass: "bg-berry",
  },
  list: {
    key: "list",
    to: "/santas-list",
    title: "Good list or bad list?",
    text: "Your team leader’s quiz decides. Good-listers get their wishlist. Bad-listers get… whatever Santa fancies.",
    bgClass: "bg-ribbons",
  },
};

function TileArt({ kind }) {
  if (kind === "draw") {
    return (
      <svg className="machine2" viewBox="0 0 200 260" aria-hidden="true">
        <defs><clipPath id="slotClip"><rect x="70" y="116" width="60" height="126" /></clipPath></defs>
        <ellipse cx="100" cy="246" rx="62" ry="8" fill="#000" opacity=".18" />
        <path d="M56 242 L82 172 H118 L144 242 Z" fill="#e46f86" stroke="#7a1020" strokeWidth="3" strokeLinejoin="round" />
        <path d="M70 242 L88 186" stroke="#fff" strokeOpacity=".25" strokeWidth="5" strokeLinecap="round" />
        <rect x="48" y="238" width="104" height="10" rx="4" fill="#7a1020" />
        <rect x="84" y="128" width="32" height="46" fill="#e46f86" stroke="#7a1020" strokeWidth="3" />
        <path d="M48 132 V88 A52 52 0 0 1 152 88 V132 Z" fill="#e46f86" stroke="#7a1020" strokeWidth="3" strokeLinejoin="round" />
        <path d="M60 120 V90 A40 40 0 0 1 84 52" stroke="#fff" strokeOpacity=".3" strokeWidth="6" fill="none" strokeLinecap="round" />
        <rect x="64" y="64" width="72" height="38" rx="16" fill="#fbf4ea" stroke="#7a1020" strokeWidth="3" />
        <text x="100" y="80" textAnchor="middle" fontFamily="Averia Serif, Georgia, serif" fontWeight="700" fontSize="11" fill="#7a1020">Names</text>
        <text x="100" y="94" textAnchor="middle" fontFamily="Averia Serif, Georgia, serif" fontWeight="700" fontSize="11" fill="#7a1020">inside</text>
        <rect x="74" y="111" width="52" height="7" rx="3.5" fill="#4e0a15" />
        <g clipPath="url(#slotClip)"><g className="tk">
          <rect x="77" y="116" width="46" height="100" rx="2" fill="#fffaf0" stroke="#c41e3a" strokeWidth="2" strokeDasharray="4 3" />
          <text x="100" y="138" textAnchor="middle" fontFamily="Averia Serif, Georgia, serif" fontWeight="600" fontSize="9" fill="#3a0a12">You{"’"}re</text>
          <text x="100" y="150" textAnchor="middle" fontFamily="Averia Serif, Georgia, serif" fontWeight="600" fontSize="9" fill="#3a0a12">Santa for</text>
          <rect x="84" y="158" width="32" height="9" rx="2" fill="#3a0a12" />
          <text x="100" y="190" textAnchor="middle" fontFamily="Last Christmas, Averia Serif, Georgia, serif" fontWeight="700" fontSize="14" fill="#7a1020">Shh!</text>
        </g></g>
        <g transform="translate(100 34)">
          <path d="M0 0 C-14 -22 -40 -18 -34 -2 C-30 8 -12 6 0 0 Z M0 0 C14 -22 40 -18 34 -2 C30 8 12 6 0 0 Z" fill="#fbf4ea" stroke="#7a1020" strokeWidth="3" />
          <path d="M-3 3 L-14 24 M3 3 L14 24" stroke="#fbf4ea" strokeWidth="6" strokeLinecap="round" />
          <circle r="6" fill="#fbf4ea" stroke="#7a1020" strokeWidth="3" />
        </g>
      </svg>
    );
  }
  if (kind === "wishlists") {
    return (
      <div className="t-clipboard">
        <div className="t-clip" />
        <div className="t-receipt">
          <h3>{"Dear Santa"}</h3>
          <div className="t-row"><span>{"Good headphones"}</span><span>{"\u2605"}</span></div>
          <div className="t-row"><span>{"A desk plant"}</span><span>{"\u2605"}</span></div>
          <div className="t-row"><span>{"Fancy chocolate"}</span><span>{"\u2605"}</span></div>
          <div className="t-row"><span>{"Not a candle"}</span><span>{"!!"}</span></div>
          <div className="t-total"><span>{"Wishes"}</span><span>{"4"}</span></div>
          <div className="t-bars" />
        </div>
      </div>
    );
  }
  if (kind === "verdict") {
    return (
      <div className="t-envelope">
        <div className="t-env-back" />
        <div className="t-letter" data-testid="verdict-tile-letter">
          <span className="t-letter-label">Santa{"\u2019"}s verdict</span>
          <span className="t-score num">3/10</span>
          <strong className="t-headline">Regifted, but with confidence.</strong>
        </div>
        <div className="t-env-front"><span>{"\u2014 Santa"}</span></div>
        <div className="t-flap" />
      </div>
    );
  }
  // list
  return (
    <div className="t-notepad">
      <h3>{"Santa’s list"}</h3>
      <div className="t-cols">
        <div><b>{"Good"}</b><span>{"Ananya"}</span><span>{"Meera"}</span><span>{"Arjun"}</span></div>
        <div><b>{"Bad"}</b><span>{"Rohit"}</span><span>{"Kabir"}</span></div>
      </div>
      <div className="t-seal">{"Good"}<br />{"list"}</div>
    </div>
  );
}

export function HowItWorksTile({ tileKey, small = false }) {
  const t = TILES[tileKey];
  if (!t) return null;
  return (
    <Link to={t.to} className={`feat-card ${small ? "feat-single" : ""}`} data-testid={`feat-tile-${t.key}`}>
      <div className={`feat-tile ${t.bgClass}`} aria-hidden="true">
        <TileArt kind={t.key} />
      </div>
      <h3 className="feat-title">{t.title}</h3>
      <p className="feat-text">{t.text}</p>
    </Link>
  );
}

export function HowItWorksGrid() {
  return (
    <div className="feat-grid" data-testid="how-it-works-tiles">
      <HowItWorksTile tileKey="draw" />
      <HowItWorksTile tileKey="wishlists" />
      <HowItWorksTile tileKey="list" />
      <HowItWorksTile tileKey="verdict" />
    </div>
  );
}
