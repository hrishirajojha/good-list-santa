import React, { useMemo } from "react";

/**
 * ~30 small soft white dots drifting slowly down with a gentle sway,
 * fixed behind all content, pointer-events: none. Disabled for
 * prefers-reduced-motion via CSS (.snow display:none).
 */
export const Snow = React.memo(function Snow({ count = 30 }) {
  const flakes = useMemo(() => {
    const rng = mulberry32(2411);
    return Array.from({ length: count }, (_, i) => {
      const sz = 2 + rng() * 4;              // 2-6 px
      const op = 0.25 + rng() * 0.25;        // 25-50 %
      const dur = 16 + rng() * 12;           // 16-28 s fall
      const delay = -rng() * dur;            // start at random time
      const sway = 4 + rng() * 5;            // 4-9 s sway
      const left = rng() * 100;              // %
      return { i, sz, op, dur, delay, sway, left };
    });
  }, [count]);
  return (
    <div className="snow" aria-hidden="true" data-testid="snow-layer">
      {flakes.map((f) => (
        <i
          key={f.i}
          style={{
            left: `${f.left}%`,
            "--sz": `${f.sz.toFixed(2)}px`,
            "--op": f.op.toFixed(2),
            "--dur": `${f.dur.toFixed(2)}s`,
            "--delay": `${f.delay.toFixed(2)}s`,
            "--sway": `${f.sway.toFixed(2)}s`,
          }}
        />
      ))}
    </div>
  );
});

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
