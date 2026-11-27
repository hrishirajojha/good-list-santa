// Secret Santa house — wide landscape layout (4–6 windows per floor) or tall portrait
// layout (3 per floor). Ported from the user's updated secret-santa-house.html.
// Returns an SVG string whose root element carries the layout in data-layout so
// DrawPage can build the spark's flight path without re-parsing the scene.
const esc = (t) => String(t || '').replace(/[<>&]/g, '');

export default function buildScene(members, mine, group, opts) {
  const L = !!(opts && opts.landscape), n = members.length;
  const COLS = L ? Math.min(6, Math.max(4, Math.ceil(n / 2))) : 3;
  const ROWS = Math.max(1, Math.ceil(n / COLS));
  const SP = L ? 240 : 170, SIDE = L ? 300 : 210;
  const BW0 = COLS * SP + (L ? 40 : 70);
  const RS = L ? 192 : 182, W = BW0 + 2 * SIDE, dy = 350 + RS * ROWS - 878, H = 1100 + dy, CX = W / 2, DX = CX - 500;
  const C = { brick: "#a8737c", brickDark: "#8f5f68", brickLight: "#b88890", trim: "#f4e7da", trimShade: "#d9c6b5",
    roof: "#3a2431", roofLine: "#563a4c", glassDark: "#2b2340", glow1: "#fff3cf", glow2: "#f2bf62", glow3: "#c98a34",
    curtain: "#fbefdc", red: "#c41e3a", redDeep: "#8e1428", wine: "#7a1020", pine: "#2f6b45", pineDark: "#1f4a33", pineLight: "#4a8a5e",
    gold: "#e8b64c", snow: "#ffffff", snowShade: "#dfe6ee", iron: "#2a1c22", bulbs: ["#ffd36b", "#ff6b6b", "#ffe9a8", "#7fd49a", "#ffb347"] };
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const defs = `<defs>
    <linearGradient id="lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.glow1}"/><stop offset=".55" stop-color="${C.glow2}"/><stop offset="1" stop-color="${C.glow3}"/></linearGradient>
    <linearGradient id="dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a3f66"/><stop offset="1" stop-color="${C.glassDark}"/></linearGradient>
    <radialGradient id="halo"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <radialGradient id="spill"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".5"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="bulb"><stop offset="0" stop-color="#fff6d8" stop-opacity="1"/><stop offset=".35" stop-color="#ffd36b" stop-opacity=".7"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
    <radialGradient id="sparkGlow"><stop offset="0" stop-color="#ffffff"/><stop offset=".18" stop-color="#fff3c4" stop-opacity=".95"/><stop offset=".45" stop-color="#ffd36b" stop-opacity=".45"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <radialGradient id="bR" cx=".35" cy=".3"><stop offset="0" stop-color="#ff8a9b"/><stop offset=".55" stop-color="#c41e3a"/><stop offset="1" stop-color="#6e0f1d"/></radialGradient>
    <radialGradient id="bG" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0b8"/><stop offset=".55" stop-color="#e2b04a"/><stop offset="1" stop-color="#8a611c"/></radialGradient>
    <radialGradient id="bP" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0f3"/><stop offset=".55" stop-color="#e8a3b2"/><stop offset="1" stop-color="#a85a6b"/></radialGradient>
    <radialGradient id="bE" cx=".35" cy=".3"><stop offset="0" stop-color="#9fe0b5"/><stop offset=".55" stop-color="#2f6b45"/><stop offset="1" stop-color="#143524"/></radialGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe7a8" stop-opacity="0"/></radialGradient>
    <linearGradient id="shadeX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a0f18" stop-opacity=".35"/><stop offset=".18" stop-color="#2a0f18" stop-opacity="0"/><stop offset=".82" stop-color="#2a0f18" stop-opacity="0"/><stop offset="1" stop-color="#2a0f18" stop-opacity=".4"/></linearGradient>
    <linearGradient id="shadeY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f18" stop-opacity=".15"/><stop offset=".6" stop-color="#2a0f18" stop-opacity="0"/><stop offset="1" stop-color="#2a0f18" stop-opacity=".3"/></linearGradient>
    <linearGradient id="snowGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e9e4ea"/></linearGradient>
    <pattern id="bricks" width="40" height="18" patternUnits="userSpaceOnUse"><rect width="40" height="18" fill="${C.brick}"/><rect x="1" y="1" width="18" height="7" fill="${C.brickLight}" opacity=".35"/><rect x="21" y="10" width="17" height="7" fill="${C.brickDark}" opacity=".35"/><path d="M0 17.5H40M20 0V9M0 9H40M0 9V18M40 9V18" stroke="${C.brickDark}" stroke-width="1.1" opacity=".6"/></pattern>
    <pattern id="zinc" width="22" height="10" patternUnits="userSpaceOnUse"><rect width="22" height="10" fill="${C.roof}"/><path d="M0 0V10M11 0V10" stroke="${C.roofLine}" stroke-width="1.6"/></pattern>
  </defs>`;
  let back = "", s = "", front = "";
  const bow = (x, y, k = 1, col = C.red) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0 C-10 -14 -24 -10 -18 0 C-14 6 -6 4 0 0 Z M0 0 C10 -14 24 -10 18 0 C14 6 6 4 0 0 Z" fill="${col}"/><path d="M-2 2 L-9 18 M2 2 L9 18" stroke="${col}" stroke-width="4" stroke-linecap="round"/><circle r="4" fill="${C.redDeep}"/></g>`;
  const wreath = (x, y, r = 14) => { let w = `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.pineDark}" stroke-width="${r * 0.55}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${C.pine}" stroke-width="${r * 0.3}" stroke-dasharray="3 3"/>`; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; w += `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="2.4" fill="${C.red}"/>`; } return w + bow(x, y + r * 0.9, r / 22); };
  const icicles = (x0, x1, y, max = 12) => { let p = ""; for (let x = x0 + 4; x < x1 - 4; x += 7 + rnd() * 7) { const l = 4 + rnd() * max; p += `<path d="M${x.toFixed(1)} ${y} l2.4 0 l-1.2 ${l.toFixed(1)} Z" fill="#eef6ff" opacity=".95"/>`; } return p; };
  const bulbs = (pts, r = 3.2) => pts.map(([x, y], i) => `<g class="bl" data-x="${x.toFixed(0)}" data-y="${y.toFixed(0)}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r * 3.2}" fill="url(#bulb)" opacity=".75"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${C.bulbs[i % C.bulbs.length]}"/></g>`).join("");
  const swag = (x0, x1, y, nn, sag) => { let d = `M${x0} ${y}`, pts = [], g = ""; const w = (x1 - x0) / nn; for (let i = 0; i < nn; i++) { const a = x0 + i * w; d += ` Q${a + w / 2} ${y + sag * 2} ${a + w} ${y}`; for (let k = 1; k < 6; k++) { const t = k / 6; pts.push([a + w * t, y + 2 * sag * t * (1 - t) * 2 + 1]); } } g += `<path d="${d}" stroke="${C.pineDark}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${C.pine}" stroke-width="5" fill="none" stroke-dasharray="2 4" stroke-linecap="round"/>`; g += bulbs(pts, 2.4); for (let i = 0; i <= nn; i++) g += bow(x0 + i * w, y - 2, 0.55); return g; };
  const pine = (cx, base, h, opts2 = {}) => { const col = opts2.white ? "#fbf4ee" : C.pineDark, col2 = opts2.white ? "#eadbd3" : C.pine; let p = `<rect x="${cx - h * 0.03}" y="${base - h * 0.06}" width="${h * 0.06}" height="${h * 0.08}" fill="#5b3418"/>`; for (let i = 0; i < 4; i++) { const b = base - h * 0.05 - i * h * 0.2, tw = h * 0.33 * (1 - i * 0.2); p += `<path d="M${cx - tw} ${b} Q${cx} ${b - 10} ${cx + tw} ${b} L${cx} ${b - h * 0.36} Z" fill="${col}"/><path d="M${cx - tw} ${b} Q${cx - tw * 0.3} ${b - 8} ${cx} ${b - 9} L${cx} ${b - h * 0.36} Z" fill="${col2}" opacity=".55"/>`; if (!opts2.white) p += `<path d="M${cx - tw * 0.95} ${b - 2} q${tw * 0.3} -8 ${tw * 0.6} -2 q${tw * 0.4} -10 ${tw * 0.75} -1 q${tw * 0.3} -7 ${tw * 0.55} 1" fill="none" stroke="${C.snow}" stroke-width="5" stroke-linecap="round"/>`; } const pts = []; for (let i = 0; i < (opts2.lights || 0); i++) { const yy = base - h * 0.08 - rnd() * h * 0.72, half = h * 0.3 * (1 - (base - yy) / (h * 0.95)); pts.push([cx + (rnd() * 2 - 1) * half * 0.9, yy]); } if (opts2.lights) p += bulbs(pts, 2.6); if (opts2.baubles) for (let i = 0; i < opts2.baubles; i++) { const yy = base - h * 0.08 - rnd() * h * 0.72, half = h * 0.3 * (1 - (base - yy) / (h * 0.95)); p += `<circle cx="${(cx + (rnd() * 2 - 1) * half * 0.9).toFixed(1)}" cy="${yy.toFixed(1)}" r="3.6" fill="${opts2.bauble || C.red}"/>`; } if (opts2.star !== false) p += `<path d="M${cx} ${base - h * 0.98} l4 9 l10 1 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 l10 -1 Z" fill="${opts2.white ? C.red : C.gold}"/>`; return p; };
  const gift = (x, y, w, h, box, rib) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="${box}"/><rect x="${x + w * 0.62}" y="${y - h}" width="${w * 0.38}" height="${h}" fill="#000" opacity=".12"/><rect x="${x + w / 2 - 3}" y="${y - h}" width="6" height="${h}" fill="${rib}"/><rect x="${x}" y="${y - h * 0.55}" width="${w}" height="5" fill="${rib}"/>${bow(x + w / 2, y - h, 0.5, rib)}<path d="M${x - 1} ${y - h + 1} q${w / 2} -6 ${w + 2} 0" fill="${C.snow}"/>`;
  const lamp = (lx, by) => `<circle class="lt" data-x="${lx}" data-y="${by - 200}" cx="${lx}" cy="${by - 200}" r="90" fill="url(#lamp)"/><rect x="${lx - 4}" y="${by - 200}" width="8" height="200" fill="${C.iron}"/><rect x="${lx - 10}" y="${by - 12}" width="20" height="12" fill="${C.iron}"/>` + wreath(lx, by - 130, 11) + `<path d="M${lx - 16} ${by - 212} h32 l-6 30 h-20 Z" fill="#ffe7a8" stroke="${C.iron}" stroke-width="3"/><path class="shade" data-x="${lx}" data-y="${by - 200}" d="M${lx - 16} ${by - 212} h32 l-6 30 h-20 Z" fill="#2b2340"/><path d="M${lx - 19} ${by - 212} l19 -16 l19 16 Z" fill="${C.iron}"/><path d="M${lx - 21} ${by - 214} q21 -18 42 0" fill="${C.snow}"/>`;
  const bauble = (x, y, len, g, r = 9) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + len}" stroke="${C.gold}" stroke-width="1.2"/><rect x="${x - 3.5}" y="${y + len - 1}" width="7" height="5" rx="1.5" fill="${C.gold}"/><circle cx="${x}" cy="${y + len + 4 + r}" r="${r}" fill="url(#${g})"/><path d="M${x - r * 0.8} ${y + len + 4 + r} Q${x} ${y + len + 4 + r * 1.4} ${x + r * 0.8} ${y + len + 4 + r}" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" fill="none"/><circle cx="${x - r * 0.35}" cy="${y + len + 4 + r * 0.6}" r="${r * 0.2}" fill="#fff" opacity=".7"/>`;
  const cane = (x, base, h) => { const d = `M${x} ${base} V${base - h + 14} A14 14 0 0 1 ${x + 28} ${base - h + 14} V${base - h + 24}`; return `<path d="${d}" stroke="#fff" stroke-width="11" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${C.red}" stroke-width="11" fill="none" stroke-dasharray="7 7"/>` + bow(x + 2, base - h * 0.45, 0.55, C.pine); };
  const poinsettia = (x, y) => { let p = `<path d="M${x - 16} ${y} h32 l-4 22 h-24 Z" fill="${C.gold}"/><rect x="${x - 18}" y="${y - 4}" width="36" height="7" rx="2" fill="#c9952f"/>`; for (let i = 0; i < 6; i++) { const a = i * 1.047 - 1.57; p += `<path d="M${x} ${y - 14} q${(Math.cos(a) * 18 - Math.sin(a) * 7).toFixed(1)} ${(Math.sin(a) * 18 + Math.cos(a) * 7).toFixed(1)} ${(Math.cos(a) * 30).toFixed(1)} ${(Math.sin(a) * 30).toFixed(1)} q${(-Math.cos(a) * 12 - Math.sin(a) * 7).toFixed(1)} ${(-Math.sin(a) * 12 + Math.cos(a) * 7).toFixed(1)} ${(-Math.cos(a) * 30).toFixed(1)} ${(-Math.sin(a) * 30).toFixed(1)}Z" fill="${C.red}"/>`; } for (let i = 0; i < 3; i++) p += `<path d="M${x} ${y - 10} l${-14 + i * 14} 10" stroke="${C.pine}" stroke-width="5" stroke-linecap="round"/>`; return p + `<circle cx="${x}" cy="${y - 14}" r="3.5" fill="${C.gold}"/>`; };
  const skyStar = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#bulb)" opacity=".55"/><path d="M${x} ${y - r}Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y}Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r}Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y}Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r}Z" fill="#fff3c4"/>`;
  const postbox = (x, base) => `<rect x="${x - 22}" y="${base - 8}" width="44" height="8" rx="2" fill="${C.iron}"/><path d="M${x - 18} ${base - 8} V${base - 70} A18 14 0 0 1 ${x + 18} ${base - 70} V${base - 8} Z" fill="${C.red}"/><path d="M${x - 20} ${base - 70} A20 16 0 0 1 ${x + 20} ${base - 70} Z" fill="${C.redDeep}"/><rect x="${x - 11}" y="${base - 60}" width="22" height="4" rx="2" fill="${C.iron}"/><rect x="${x - 10}" y="${base - 46}" width="20" height="14" rx="2" fill="${C.trim}"/><path d="M${x - 10} ${base - 46} l10 8 l10 -8" stroke="${C.red}" stroke-width="1.6" fill="none"/><path d="M${x - 22} ${base - 78} q22 -16 44 0" fill="${C.snow}"/>` + wreath(x, base - 22, 7);
  const drape = (x0, y0, x1, y1, sag) => { const pts = [], mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + sag; for (let k = 1; k < 18; k++) { const t = k / 18; pts.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1]); } return `<path d="M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}" stroke="#3b2a20" stroke-width="1.4" fill="none"/>` + bulbs(pts, 2.6); };

  const X0 = SIDE, X1 = SIDE + BW0, BW = X1 - X0, FY = 330, GY = 930 + dy;
  back += skyStar(W * 0.12, 130, 9) + skyStar(W * 0.88, 96, 11) + skyStar(W * 0.82, 250, 6) + skyStar(W * 0.17, 320, 6) + skyStar(W * 0.93, 380, 5) + skyStar(W * 0.06, 470, 5);
  back += `<ellipse cx="${CX}" cy="${985 + dy}" rx="${BW / 2 + 180}" ry="40" fill="#1a0a06" opacity=".35"/>`;
  for (const cx of [X0 + 52, X1 - 82]) s += `<rect x="${cx}" y="120" width="30" height="80" fill="${C.brickDark}"/><rect x="${cx}" y="120" width="30" height="80" fill="url(#bricks)" opacity=".6"/><rect x="${cx - 5}" y="114" width="40" height="11" rx="3" fill="${C.trim}"/><path d="M${cx - 6} 116 q20 -14 42 0" fill="${C.snow}"/>` + wreath(cx + 15, 160, 9);
  s += `<path d="M${X0 - 10} 332 L${X0 + 28} 180 H${X1 - 28} L${X1 + 10} 332 Z" fill="url(#zinc)"/>`;
  s += `<path d="M${X0 - 10} 332 L${X0 + 28} 180 H${X1 - 28} L${X1 + 10} 332 Z" fill="url(#shadeX)"/>`;
  s += `<path d="M${X0 + 22} 182 H${X1 - 22}" stroke="${C.snow}" stroke-width="10" stroke-linecap="round"/>`;
  { const pts = []; for (let x = X0 + 30; x <= X1 - 30; x += 18) pts.push([x, 194 + 5 * Math.sin((x - X0) / 28)]); s += `<path d="M${X0 + 30} 194 ${pts.map(([x, y]) => `L${x} ${y}`).join(" ")}" stroke="#3b2a20" stroke-width="1.2" fill="none"/>` + bulbs(pts, 2.8); }
  const dormer = (cx, w, h, label) => {
    const top = 300 - h;
    let d = `<path d="M${cx - w / 2 - 10} ${top} L${cx} ${top - 36} L${cx + w / 2 + 10} ${top} Z" fill="${C.trim}"/><path d="M${cx - w / 2 - 14} ${top + 2} L${cx} ${top - 40} L${cx + w / 2 + 14} ${top + 2}" fill="none" stroke="${C.snow}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
    d += `<rect x="${cx - w / 2 - 8}" y="${top}" width="${w + 16}" height="${h}" fill="${C.trim}"/><rect x="${cx - w / 2 - 8}" y="${top}" width="${w + 16}" height="${h}" fill="url(#shadeY)"/>`;
    if (label) {
      d += `<rect x="${cx - w / 2}" y="${top + 10}" width="${w}" height="${h - 24}" rx="6" fill="${C.wine}"/>`;
      d += `<text x="${cx}" y="${top + h / 2 + 4}" text-anchor="middle" font-family="Last Christmas, Averia Serif, Georgia, serif" font-weight="700" font-size="26" fill="${C.trim}">${esc(String(label).replace(/_/g, " "))}</text>`;
      d += `<text x="${cx}" y="${top + h / 2 + 24}" text-anchor="middle" font-family="Averia Serif, Georgia, serif" font-style="italic" font-size="14" fill="${C.glow1}">Secret Santa</text>`;
      { const pts = [], x0 = cx - w / 2 - 2, x1 = cx + w / 2 + 2, y0 = top + 8, y1 = top + h - 12; for (let x = x0; x <= x1; x += 13) { pts.push([x, y0], [x, y1]); } for (let y = y0 + 13; y < y1; y += 13) { pts.push([x0, y], [x1, y]); } d += bulbs(pts, 2.2); }
      d += bow(cx, top - 26, 1.25);
    } else {
      d += `<ellipse class="sp" data-x="${cx}" data-y="${top + h / 2}" cx="${cx}" cy="${top + h / 2}" rx="${w}" ry="${h * 0.8}" fill="url(#spill)"/><rect x="${cx - w / 2}" y="${top + 8}" width="${w}" height="${h - 18}" rx="${w / 2}" fill="url(#lit)"/><rect class="shade" data-x="${cx}" data-y="${top + h / 2}" x="${cx - w / 2}" y="${top + 8}" width="${w}" height="${h - 18}" rx="${w / 2}" fill="url(#dark)"/><path d="M${cx} ${top + 8}V${292}M${cx - w / 2} ${top + h / 2}H${cx + w / 2}" stroke="${C.trim}" stroke-width="3"/>`;
      d += `<path d="M${cx - 3} ${top + h - 14} v-10 M${cx + 3} ${top + h - 14} v-10" stroke="#fff3cf" stroke-width="3"/><circle cx="${cx - 3}" cy="${top + h - 27}" r="2.5" fill="#ff9d3b"/><circle cx="${cx + 3}" cy="${top + h - 27}" r="2.5" fill="#ff9d3b"/>`;
    }
    d += `<rect x="${cx - w / 2 - 12}" y="292" width="${w + 24}" height="9" rx="3" fill="${C.snow}"/>` + icicles(cx - w / 2 - 12, cx + w / 2 + 12, 300, 8);
    return d;
  };
  s += L ? dormer(X0 + BW * 0.12, 52, 82) + dormer(X0 + BW * 0.3, 52, 82) + dormer(CX, 200, 104, group) + dormer(X1 - BW * 0.3, 52, 82) + dormer(X1 - BW * 0.12, 52, 82)
    : dormer(CX - 148, 52, 82) + dormer(CX, 180, 104, group) + dormer(CX + 148, 52, 82);
  s += `<rect x="${X0}" y="${FY}" width="${BW}" height="${GY - FY}" fill="url(#bricks)"/>`;
  s += `<g id="spills"></g>`;
  s += `<rect x="${X0}" y="${FY}" width="${BW}" height="${GY - FY}" fill="url(#shadeX)"/><rect x="${X0}" y="${FY}" width="${BW}" height="${GY - FY}" fill="url(#shadeY)"/>`;
  s += `<rect x="${X0}" y="${FY}" width="14" height="${GY - FY}" fill="${C.trim}"/><rect x="${X1 - 14}" y="${FY}" width="14" height="${GY - FY}" fill="${C.trim}"/>`;
  for (let y = FY + 20; y < GY; y += 40) s += `<rect x="${X0 - 2}" y="${y}" width="18" height="18" fill="${C.trimShade}" opacity=".5"/><rect x="${X1 - 16}" y="${y}" width="18" height="18" fill="${C.trimShade}" opacity=".5"/>`;
  s += `<rect x="${X0 - 18}" y="${FY - 8}" width="${BW + 36}" height="18" rx="4" fill="${C.trim}"/><rect x="${X0 - 18}" y="${FY + 10}" width="${BW + 36}" height="6" fill="#000" opacity=".15"/><path d="M${X0 - 18} ${FY - 6} H${X1 + 18}" stroke="${C.snow}" stroke-width="12" stroke-linecap="round"/>`;
  for (let i = 0; i < Math.floor((BW + 20) / 15.4); i++) s += `<rect x="${X0 - 10 + i * 15.4}" y="${FY + 12}" width="8" height="7" fill="${C.trimShade}"/>`;
  s += icicles(X0 - 14, X1 + 14, FY + 16, 14);
  s += swag(X0 - 6, X1 + 6, FY + 26, Math.round(BW / 116), 10);
  const rowsY = Array.from({ length: ROWS }, (_, i) => 350 + RS * i), cols = Array.from({ length: COLS }, (_, i) => X0 + (BW0 - COLS * SP) / 2 + SP * (i + 0.5));
  const bands = rowsY.slice(0, -1).map((y) => y + RS - 8);
  for (const y of bands) s += `<rect x="${X0}" y="${y}" width="${BW}" height="10" fill="${C.trim}"/><rect x="${X0}" y="${y + 10}" width="${BW}" height="5" fill="#000" opacity=".14"/><path d="M${X0} ${y + 1} H${X1}" stroke="${C.snow}" stroke-width="4"/>` + icicles(X0 + 14, X1 - 14, y + 10, 7);
  const types = ["arch-balcony-candle", "pediment-tree", "arch-bow", "rect-balcony-wreath", "arch-bow-candle", "rect-wreath", "arch-bow", "pediment-balcony-tree", "arch-balcony-bow"];
  const slots = []; rowsY.forEach((y, r) => cols.forEach((x, c) => slots.push({ x, y, t: types[(r * COLS + c + (L ? r : 0)) % types.length] })));
  const h0 = L ? 108 : 100;
  const order = (() => {
    const total = slots.length, idx = Array.from({ length: total }, (_, i) => i);
    if (!L && n === 8 && total === 9) return [0, 1, 2, 3, 5, 6, 7, 8];
    if (n >= total) return idx;
    const last = (ROWS - 1) * COLS, spare = total - n, skip = new Set();
    for (let k = 0; k < spare; k++) skip.add(k % 2 ? last + COLS - 1 - (k >> 1) : last + (k >> 1));
    return idx.filter((i) => !skip.has(i));
  })();
  const spillMarkup = [];
  const win = (sl, m, isMine) => {
    const w = L ? 96 : 84, h = L ? 108 : 100, x = sl.x - w / 2, y = sl.y, t = sl.t, lit = !m || m.joined, arch = t.startsWith("arch");
    let g = "";
    if (lit) spillMarkup.push(`<ellipse class="sp" data-x="${sl.x}" data-y="${y + 50}" cx="${sl.x}" cy="${y + h * 0.55}" rx="${w * 1.05}" ry="${h * 0.85}" fill="url(#spill)"/>`);
    if (isMine) g += `<ellipse class="halo" cx="${sl.x}" cy="${y + 50}" rx="84" ry="92" fill="url(#halo)"/>`;
    const frame = arch ? `M${x - 9} ${y + h + 6} V${y + 30} A${w / 2 + 9} ${w / 2 + 9} 0 0 1 ${x + w + 9} ${y + 30} V${y + h + 6} Z` : `M${x - 9} ${y - 7} H${x + w + 9} V${y + h + 6} H${x - 9} Z`;
    g += `<path d="${frame}" fill="${C.trim}"/><path d="${frame}" fill="url(#shadeY)" opacity=".7"/>`;
    if (t.includes("pediment")) g += `<path d="M${x - 17} ${y - 7} L${sl.x} ${y - 34} L${x + w + 17} ${y - 7} Z" fill="${C.trim}"/><path d="M${x - 21} ${y - 5} L${sl.x} ${y - 38} L${x + w + 21} ${y - 5}" fill="none" stroke="${C.snow}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>` + icicles(x - 14, x + w + 14, y - 6, 6);
    else if (arch) g += `<path d="M${x - 11} ${y + 30} A${w / 2 + 11} ${w / 2 + 11} 0 0 1 ${x + w + 11} ${y + 30}" fill="none" stroke="${C.snow}" stroke-width="7" stroke-linecap="round"/><rect x="${sl.x - 6}" y="${y - 12}" width="12" height="14" rx="2" fill="${C.trimShade}"/>`;
    else g += `<rect x="${x - 13}" y="${y - 13}" width="${w + 26}" height="9" rx="4" fill="${C.snow}"/>` + icicles(x - 12, x + w + 12, y - 4, 6);
    const glass = arch ? `M${x} ${y + h} V${y + 30} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + 30} V${y + h} Z` : `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
    g += `<path d="${glass}" fill="${lit ? "url(#lit)" : "url(#dark)"}"/>`;
    if (lit) {
      if (t.includes("tree") && !isMine) g += `<path d="M${sl.x} ${y + h - 62} L${sl.x + 16} ${y + h - 8} H${sl.x - 16} Z" fill="${C.pineDark}" opacity=".85"/>` + bulbs([[sl.x - 6, y + h - 30], [sl.x + 7, y + h - 22], [sl.x, y + h - 42], [sl.x - 9, y + h - 14], [sl.x + 10, y + h - 12]], 1.8);
      g += `<path d="M${x} ${y + (arch ? 18 : 0)} Q${x + 15} ${y + 52} ${x + 6} ${y + h} H${x} Z" fill="${C.curtain}"/><path d="M${x + w} ${y + (arch ? 18 : 0)} Q${x + w - 15} ${y + 52} ${x + w - 6} ${y + h} H${x + w} Z" fill="${C.curtain}"/>`;
      g += `<path d="M${x + 4} ${y + 58} q6 2 10 -2 M${x + w - 4} ${y + 58} q-6 2 -10 -2" stroke="${C.red}" stroke-width="2.4" fill="none"/>`;
      g += `<path d="M${x + 6} ${y + 46} L${x + 22} ${y + 26}" stroke="#fff" stroke-opacity=".35" stroke-width="5"/>`;
    } else {
      g += `<path d="M${x + 6} ${y + 44} L${x + 28} ${y + 22}" stroke="#fff" stroke-opacity=".18" stroke-width="7"/><path d="M${x} ${y + (arch ? 18 : 0)} H${x + w} V${y + h} H${x} Z" fill="#1d1830" opacity=".35"/>`;
    }
    if (lit) g += `<path class="shade" data-x="${sl.x}" data-y="${y + 50}" d="${glass}" fill="url(#dark)"/>`;
    g += `<path d="M${sl.x} ${y} V${y + h} M${x} ${y + h * 0.42} H${x + w} M${x} ${y + h * 0.72} H${x + w}" stroke="${C.trim}" stroke-width="3"/>`;
    if (isMine && lit) g += `<g transform="translate(${sl.x} ${y + h * 0.52})"><rect x="-17" y="-6" width="34" height="25" rx="2" fill="${C.wine}"/><rect x="-19" y="-13" width="38" height="9" rx="2" fill="${C.red}"/><rect x="-3" y="-13" width="6" height="32" fill="${C.gold}"/><path d="M0 -13 C-8 -26 -21 -22 -15 -14 Z M0 -13 C8 -26 21 -22 15 -14 Z" fill="${C.gold}"/></g>`;
    if (lit && t.includes("candle")) g += `<rect x="${x + 10}" y="${y + h - 22}" width="5" height="18" fill="#fff8e6"/><circle cx="${x + 12.5}" cy="${y + h - 26}" r="3" fill="#ff9d3b"/><rect x="${x + w - 15}" y="${y + h - 22}" width="5" height="18" fill="#fff8e6"/><circle cx="${x + w - 12.5}" cy="${y + h - 26}" r="3" fill="#ff9d3b"/>`;
    g += `<rect x="${x - 15}" y="${y + h + 4}" width="${w + 30}" height="10" rx="2" fill="${C.trim}"/><rect x="${x - 13}" y="${y + h + 14}" width="${w + 26}" height="5" fill="#000" opacity=".16"/><path d="M${x - 15} ${y + h + 5} q${(w + 30) / 2} -13 ${w + 30} 0" fill="${C.snow}"/>` + icicles(x - 12, x + w + 12, y + h + 14, 7);
    if (t.includes("box")) { g += `<rect x="${x - 6}" y="${y + h + 14}" width="${w + 12}" height="16" rx="2" fill="${C.wine}"/>`; for (let k = 0; k < 7; k++) g += `<path d="M${x - 2 + k * ((w + 4) / 6)} ${y + h + 15} l-6 -12 M${x - 2 + k * ((w + 4) / 6)} ${y + h + 15} l6 -12" stroke="${C.pine}" stroke-width="3" stroke-linecap="round"/><circle cx="${x + 1 + k * ((w + 4) / 6)}" cy="${y + h + 8}" r="2.4" fill="${C.red}"/>`; g += `<path d="M${x - 6} ${y + h + 14} q${(w + 12) / 2} -6 ${w + 12} 0" fill="${C.snow}"/>`; }
    if (t.includes("balcony")) {
      const by = y + h - 26;
      g += `<rect x="${x - 19}" y="${by}" width="${w + 38}" height="4" fill="${C.iron}"/><rect x="${x - 19}" y="${y + h + 2}" width="${w + 38}" height="4" fill="${C.iron}"/>`;
      for (let k = 0; k < 7; k++) { const cx = x - 13 + k * ((w + 26) / 6); g += `<path d="M${cx} ${by + 4} V${y + h + 2}" stroke="${C.iron}" stroke-width="2"/>`; if (k < 6) g += `<circle cx="${cx + (w + 26) / 12}" cy="${by + 14}" r="5" fill="none" stroke="${C.iron}" stroke-width="2"/>`; }
      g += `<path d="M${x - 19} ${by - 1} H${x + w + 19}" stroke="${C.snow}" stroke-width="4" stroke-linecap="round"/>`;
      const pts = []; for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push([x - 19 + (w + 38) * f, by + 4 + 10 * Math.sin(f * Math.PI)]); }
      g += `<path d="M${x - 19} ${by} Q${sl.x} ${by + 22} ${x + w + 19} ${by}" stroke="${C.pineDark}" stroke-width="6" fill="none"/>` + bulbs(pts, 2.2) + bow(x - 19, by, 0.45) + bow(x + w + 19, by, 0.45);
    }
    if (t.includes("bow")) g += bow(sl.x, y - (arch ? 10 : 4), 0.9);
    if (t.includes("wreath")) g += wreath(sl.x, y + 26, 14);
    if (m) {
      const label = isMine ? "You" : esc(String(m.name || "").replace(/_/g, " ")), pw = Math.max(72, label.length * 10.2 + 32);
      g += `<rect x="${sl.x - pw / 2}" y="${y + h + 18}" width="${pw}" height="27" rx="13.5" fill="${isMine ? C.red : C.trim}" stroke="${isMine ? C.gold : C.trimShade}" stroke-width="1.5"/>`;
      g += `<text x="${sl.x}" y="${y + h + 37}" text-anchor="middle" font-family="Averia Serif, Georgia, serif" font-weight="700" font-size="16" fill="${isMine ? C.trim : C.wine}">${label}</text>`;
    }
    return g;
  };
  let wins = "";
  slots.forEach((sl, i) => {
    const mi = order.indexOf(i), m = mi >= 0 ? members[mi] : null, isMine = mi === mine && mi >= 0, inner = win(sl, m, isMine);
    wins += m ? `<g class="win${isMine ? " mine" : ""}${m.joined ? "" : " away"}" data-i="${mi}" tabindex="0" role="button" aria-label="${isMine ? "Your window: open your gift" : esc(m.name) + "\u2019s window"}">${inner}</g>` : `<g aria-hidden="true">${inner}</g>`;
  });
  s = s.replace(`<g id="spills"></g>`, `<g>${spillMarkup.join("")}</g>`) + wins;
  { const xs = [X0 + 42, ...cols.slice(0, -1).map((c, i) => (c + cols[i + 1]) / 2), X1 - 42], grads = ["bR", "bG", "bP", "bE"], lens = [48, 64, 52, 70, 26, 40, 34, 22, 38, 58];
    [FY + 22, ...bands.map((b) => b + 10)].forEach((y0, r) => xs.forEach((x, i) => { const k = r * 7 + i; s += bauble(x, y0, r === 0 ? lens[k % 4] + 0 : lens[4 + (k % 6)] * 0.8, grads[(k + r) % 4], r === 0 ? 9 + (k % 3) : 7 + (k % 3)); })); }
  s += `<g transform="translate(0 ${30 + dy})">`;
  s += `<rect x="${X0 - 8}" y="826" width="${BW + 16}" height="13" fill="${C.trim}"/><rect x="${X0}" y="839" width="${BW}" height="6" fill="#000" opacity=".15"/>`;
  s += `<rect x="${X0}" y="839" width="${BW}" height="${GY - 839 + 60}" fill="${C.trim}"/>`;
  for (let i = 0; i < 7; i++) s += `<path d="M${X0} ${852 + i * 16}H${X1}" stroke="${C.trimShade}" stroke-width="1.5"/>`;
  s += `<g transform="translate(${DX} 0)">`;
  for (const cx of (L ? [500 - 380, 500 - 190, 500 + 190, 500 + 380] : [330, 670])) {
    s += `<ellipse class="sp" data-x="${cx}" data-y="910" cx="${cx}" cy="900" rx="70" ry="60" fill="url(#spill)"/><path d="M${cx - 38} 952 V884 A38 38 0 0 1 ${cx + 38} 884 V952 Z" fill="url(#lit)"/>`;
    s += `<path d="M${cx - 30} 952 V924 h60 V952" fill="#c97f8f" opacity=".5"/>` + gift(cx - 26, 952, 18, 16, C.red, C.gold) + gift(cx - 4, 952, 22, 20, C.pineDark, C.red) + gift(cx + 18, 952, 14, 12, C.gold, C.red);
    s += `<path class="shade" data-x="${cx}" data-y="910" d="M${cx - 38} 952 V884 A38 38 0 0 1 ${cx + 38} 884 V952 Z" fill="url(#dark)"/>`;
    s += `<path d="M${cx} 846V952M${cx - 38} 900H${cx + 38}" stroke="${C.trim}" stroke-width="3"/><path d="M${cx - 42} 884 A42 42 0 0 1 ${cx + 42} 884" fill="none" stroke="${C.snow}" stroke-width="7"/>` + bow(cx, 842, 0.6);
  }
  s += `<ellipse class="sp" data-x="500" data-y="900" cx="500" cy="900" rx="80" ry="70" fill="url(#spill)"/><path d="M458 960 V878 A42 42 0 0 1 542 878 V960 Z" fill="#f6efe6" stroke="${C.trimShade}" stroke-width="3"/><path d="M500 878V960" stroke="${C.trimShade}" stroke-width="2"/><path d="M462 878 A38 38 0 0 1 538 878 Z" fill="url(#lit)"/><path class="shade" data-x="500" data-y="880" d="M462 878 A38 38 0 0 1 538 878 Z" fill="url(#dark)"/>`;
  s += wreath(500, 910, 16) + `<circle cx="490" cy="938" r="2.6" fill="${C.gold}"/><circle cx="510" cy="938" r="2.6" fill="${C.gold}"/>`;
  { const pts = []; let d = ""; for (let k = 0; k <= 16; k++) { const a = Math.PI - (k / 16) * Math.PI; const px = 500 + Math.cos(a) * 58, py = 880 - Math.sin(a) * 58; pts.push([px, py]); d += (k ? "L" : "M") + px.toFixed(1) + " " + py.toFixed(1); }
    s += `<path d="${d} M442 880 V958 M558 880 V958" stroke="${C.pineDark}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${C.pine}" stroke-width="6" fill="none" stroke-dasharray="2 4"/>` + bulbs(pts.concat([[442, 900], [442, 925], [442, 950], [558, 900], [558, 925], [558, 950]]), 2.4) + bow(500, 820, 0.8);
  }
  for (const tx of [414, 586]) s += `<rect x="${tx - 12}" y="938" width="24" height="22" rx="3" fill="${C.wine}"/><rect x="${tx - 14}" y="934" width="28" height="7" rx="2" fill="${C.redDeep}"/>` + pine(tx, 936, 70, { lights: 8, star: false });
  for (const lx of [446, 554]) s += `<rect x="${lx - 7}" y="944" width="14" height="18" rx="2" fill="${C.iron}"/><rect x="${lx - 5}" y="947" width="10" height="12" fill="#ffd36b"/><g class="bl" data-x="${lx}" data-y="953"><circle cx="${lx}" cy="953" r="14" fill="url(#bulb)" opacity=".7"/></g>`;
  s += `</g>`;
  s += cane(X0 + 22, 960, 96) + cane(X1 - 50, 960, 96);
  s += `</g>`;
  front += `<g transform="translate(0 ${30 + dy})">`;
  front += `<path d="M0 955 Q${CX} 925 ${W} 955 V1100 H0 Z" fill="url(#snowGround)"/><path d="M0 972 Q${CX} 944 ${W} 972" stroke="${C.snowShade}" stroke-width="4" fill="none"/>`;
  const lampL = X0 - 68, lampR = X1 + 68, cornerY = (bands.length ? bands[bands.length - 1] : FY + 150) - 30 - dy;
  front += drape(lampL, 752, X0 + 6, cornerY, 34) + drape(lampR, 752, X1 - 6, cornerY, 34) + lamp(lampL, 965) + lamp(lampR, 965);
  front += pine(X0 - SIDE * 0.75, 1000, 300, { lights: 34, baubles: 10 }) + pine(X0 - 14, 1014, 150, { white: true, baubles: 9, bauble: C.red }) + pine(X1 + SIDE * 0.75, 1004, 320, { lights: 36, baubles: 12 }) + pine(X1 + 16, 1016, 145, { white: true, baubles: 8, bauble: "#d77a8b" });
  front += `<g transform="translate(${X0 + 58} 1008) scale(.9)"><circle r="30" fill="#fff"/><circle cy="-44" r="21" fill="#fff"/><circle cy="-44" r="21" fill="none" stroke="${C.snowShade}" stroke-width="2"/><circle r="30" fill="none" stroke="${C.snowShade}" stroke-width="2"/><rect x="-18" y="-34" width="36" height="8" rx="4" fill="${C.red}"/><path d="M10 -30 l8 22 l8 -2 l-6 -22 Z" fill="${C.red}"/><path d="M-14 -70 h28 v-22 h-28 Z" fill="${C.iron}"/><rect x="-20" y="-72" width="40" height="5" fill="${C.iron}"/><rect x="-14" y="-78" width="28" height="4" fill="${C.red}"/><circle cx="-7" cy="-50" r="2.4" fill="${C.iron}"/><circle cx="7" cy="-50" r="2.4" fill="${C.iron}"/><path d="M0 -44 l14 3 l-14 3 Z" fill="#ef8a2c"/><circle cy="-10" r="2.6" fill="${C.iron}"/><circle cy="4" r="2.6" fill="${C.iron}"/><path d="M-28 -10 l-26 -18 M28 -10 l24 -20" stroke="#5b3418" stroke-width="3.5" stroke-linecap="round"/></g>`;
  front += `<g transform="translate(${X1 - 52} 1012)"><path d="M-48 0 H44 q14 0 14 -12" stroke="#8a5a2b" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="-44" y="-18" width="84" height="12" rx="3" fill="${C.red}"/><path d="M-40 -6 v6 M36 -6 v6" stroke="#8a5a2b" stroke-width="4"/>` + gift(-40, -18, 30, 26, C.gold, C.red) + gift(-8, -18, 26, 34, C.pineDark, C.gold) + gift(18, -18, 20, 20, C.trim, C.red) + `</g>`;
  front += gift(X0 - 170, 1020, 34, 28, C.red, C.gold) + gift(X0 - 132, 1022, 26, 22, C.trim, C.red) + gift(X0 - 90, 1024, 30, 24, C.gold, C.wine) + gift(X1 + 62, 1022, 30, 26, C.pineDark, C.gold) + gift(X1 + 96, 1024, 34, 30, C.red, C.trim) + gift(X1 + 134, 1022, 24, 20, C.gold, C.red);
  front += postbox(X0 + 162, 1006) + poinsettia(CX - 54, 992) + poinsettia(CX + 56, 992) + poinsettia(CX + 140, 996) + (L ? poinsettia(CX - 140, 996) + postbox(X1 - 150, 1006) : "");
  for (const [bx, br] of [[X0 + 26, 24], [X1 - 20, 24], [10, 30], [W - 10, 30]]) front += `<ellipse cx="${bx}" cy="1012" rx="${br * 1.4}" ry="${br * 0.8}" fill="${C.pineDark}"/><path d="M${bx - br * 1.4} 1010 q${br * 1.4} ${-br * 1.3} ${br * 2.8} 0" fill="#fff"/>`;
  front += `</g>`;
  front += `<g id="flakes"></g><g id="sparkles"></g>`;
  const layout = { W, H, CX, X0, X1, FY, dy, cols, rows: rowsY.map((y) => y + h0 / 2), lampL, lampR, lampY: 753 + 30 + dy, groundWinY: 910 + 30 + dy, streetY: 1000 + 30 + dy, shop: (L ? [120, 310, 690, 880] : [330, 670]).map((x) => x + DX), dormerY: 250, treeL: X0 - SIDE * 0.75, treeR: X1 + SIDE * 0.75 };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" data-layout='${JSON.stringify(layout)}' preserveAspectRatio="xMidYMax meet" role="img" aria-label="${esc(group)}\u2019s house">${defs}${back}${s}${front}</svg>`;
}
