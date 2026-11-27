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
    text: "Drop hints so your Santa doesn\u2019t panic-buy a candle. Good-listers\u2019 wishes must be honoured.",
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
    text: "Your team leader\u2019s quiz decides. Good-listers get their wishlist. Bad-listers get\u2026 a single festive sock, possibly.",
    bgClass: "bg-ribbons",
  },
};

function TileArt({ kind }) {
  if (kind === "draw") {
    return (
      <div className="t-machine">
        <svg className="t-bow" viewBox="0 0 120 60" aria-hidden="true">
          <path d="M60 30 C40 0 6 4 10 24 C14 40 44 36 60 30 Z M60 30 C80 0 114 4 110 24 C106 40 76 36 60 30 Z" fill="#fbf4ea" stroke="#7a1020" strokeWidth="3" />
          <path d="M58 32 L40 58 M62 32 L80 58" stroke="#fbf4ea" strokeWidth="6" strokeLinecap="round" />
          <circle cx="60" cy="30" r="7" fill="#fbf4ea" stroke="#7a1020" strokeWidth="3" />
        </svg>
        <div className="t-head"><div className="t-window">{"Names"}<br />{"inside"}</div><div className="t-slot" /></div>
        <div className="t-neck" />
        <div className="t-base" />
        <div className="t-ticket-mask"><div className="t-ticket">{"You\u2019re Santa for"}<i /><b>{"Shh!"}</b></div></div>
      </div>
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
        <div className="t-letter">{"Santa\u2019s verdict"}<span className="t-score">{"3/10"}</span><strong>{"Regifted, but with confidence."}</strong></div>
        <div className="t-env-front"><span>{"\u2014 Santa"}</span></div>
        <div className="t-flap" />
      </div>
    );
  }
  // list
  return (
    <div className="t-notepad">
      <h3>{"Santa\u2019s list"}</h3>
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
