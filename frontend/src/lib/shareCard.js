/* Renders the 1080×1350 shareable verdict card on a canvas. */
const W = 1080, H = 1350;
const C = { cream: "#FBF4EA", ink: "#3A0A12", red: "#C41E3A", pine: "#1F4A33", gold: "#E8B64C", goldSoft: "#F3D9A4", burgundy: "#5A0B16" };

const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

function wrap(ctx, text, maxW, maxLines) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (ctx.measureText(last + "…").width > maxW && last.length) last = last.slice(0, -1);
    kept[maxLines - 1] = last.replace(/[\s,.;:]+$/, "") + "…";
    return kept;
  }
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function reaction(score) {
  if (score >= 8) return "Ho ho!";
  if (score >= 5) return "Fine.";
  if (score >= 3) return "Hmm.";
  return "Oh dear.";
}

export async function renderVerdictCard(v, siteUrl) {
  await Promise.all([
    document.fonts.load('400 64px "Abril Fatface"'), document.fonts.load('italic 400 40px "Lora"'),
    document.fonts.load('400 100px "Festive"'), document.fonts.load('600 26px "Josefin Sans"'),
  ]).catch(() => {});
  const [checker, santa] = await Promise.all([loadImg("/textures/velvet-checker.png"), loadImg("/images/santa-cutout.png")]);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");

  // velvet checker showcase
  ctx.fillStyle = ctx.createPattern(checker, "repeat");
  ctx.fillRect(0, 0, W, H);
  const vg = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
  vg.addColorStop(0, "rgba(18,4,8,0)"); vg.addColorStop(1, "rgba(18,4,8,.55)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // header label
  ctx.fillStyle = C.goldSoft;
  ctx.font = '600 26px "Josefin Sans", Arial, sans-serif';
  ctx.textAlign = "left";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  ctx.fillText("SECRET SANTA · THE VERDICT", 80, 110);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

  // lace card with scalloped edge
  const cx = 70, cy = 220, cw = 940, ch = 990, R = 13, step = 26;
  ctx.save();
  ctx.shadowColor = "rgba(10,2,5,.55)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 22;
  ctx.fillStyle = C.cream;
  roundRect(ctx, cx, cy, cw, ch, 22); ctx.fill();
  ctx.restore();
  ctx.fillStyle = C.cream;
  for (let x = cx + 12; x <= cx + cw - 12; x += step) { ctx.beginPath(); ctx.arc(x, cy, R, 0, Math.PI * 2); ctx.arc(x, cy + ch, R, 0, Math.PI * 2); ctx.fill(); }
  for (let y = cy + 12; y <= cy + ch - 12; y += step) { ctx.beginPath(); ctx.arc(cx, y, R, 0, Math.PI * 2); ctx.arc(cx + cw, y, R, 0, Math.PI * 2); ctx.fill(); }
  ctx.save();
  ctx.setLineDash([12, 9]); ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(58,10,18,.4)";
  roundRect(ctx, cx + 22, cy + 22, cw - 44, ch - 44, 14); ctx.stroke();
  ctx.restore();

  // Santa in a gold-bordered velvet roundel, top right
  const fx = 850, fy = 250, fr = 118;
  ctx.save();
  ctx.shadowColor = "rgba(232,182,76,.8)"; ctx.shadowBlur = 50;
  const gg = ctx.createLinearGradient(fx - fr, fy - fr, fx + fr, fy + fr);
  gg.addColorStop(0, "#fff1c4"); gg.addColorStop(.4, C.gold); gg.addColorStop(.75, "#a87d35"); gg.addColorStop(1, "#f3d9a4");
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(fx, fy, fr + 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = C.burgundy; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  const glow = ctx.createRadialGradient(fx, fy - 20, 10, fx, fy, fr);
  glow.addColorStop(0, "rgba(255,196,120,.5)"); glow.addColorStop(1, "rgba(255,196,120,0)");
  ctx.fillStyle = glow; ctx.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
  const sw = 330, sh = sw * (santa.height / santa.width);
  ctx.drawImage(santa, fx - sw / 2, fy - fr + 6, sw, sh);
  ctx.restore();

  // speech bubble
  const say = reaction(v.score);
  ctx.font = 'italic 400 40px "Lora", Georgia, serif';
  const bw = ctx.measureText(say).width + 56, bx = fx - fr - bw - 10, by = 130;
  ctx.fillStyle = C.cream; ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  roundRect(ctx, bx, by, bw, 74, 30); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx + bw - 6, by + 30); ctx.lineTo(bx + bw + 26, by + 54); ctx.lineTo(bx + bw - 10, by + 56); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.ink; ctx.textBaseline = "middle"; ctx.fillText(say, bx + 28, by + 38); ctx.textBaseline = "alphabetic";

  // contents
  const x0 = 140, maxW = 800;
  let y = 320;
  ctx.fillStyle = C.pine;
  ctx.font = '600 24px "Josefin Sans", Arial, sans-serif';
  ctx.fillText("EFFORT SCORE", x0, y);
  y += 180;
  // candy-cane lettering for the score
  const pc = document.createElement("canvas");
  pc.width = pc.height = 24;
  const pctx = pc.getContext("2d");
  pctx.fillStyle = "#FFFFFF"; pctx.fillRect(0, 0, 24, 24);
  pctx.strokeStyle = "#C41E3A"; pctx.lineWidth = 8.5;
  for (const o of [-24, 0, 24]) { pctx.beginPath(); pctx.moveTo(o, 0); pctx.lineTo(o + 24, 24); pctx.stroke(); }
  ctx.font = '400 190px "Abril Fatface", Georgia, serif';
  ctx.fillStyle = ctx.createPattern(pc, "repeat");
  ctx.fillText(`${v.score}/10`, x0 - 4, y);
  ctx.lineWidth = 3; ctx.strokeStyle = "#8E1428";
  ctx.strokeText(`${v.score}/10`, x0 - 4, y);

  // candy cane bar
  y += 46;
  const barW = 600, barH = 34;
  ctx.fillStyle = "#efe2cf"; roundRect(ctx, x0, y, barW, barH, 17); ctx.fill();
  ctx.save();
  roundRect(ctx, x0 + 4, y + 4, Math.max(30, (barW - 8) * (v.score / 10)), barH - 8, 13); ctx.clip();
  ctx.fillStyle = C.cream; ctx.fillRect(x0, y, barW, barH);
  ctx.fillStyle = C.red;
  for (let sx = x0 - 60; sx < x0 + barW + 60; sx += 32) { ctx.beginPath(); ctx.moveTo(sx, y + barH); ctx.lineTo(sx + 16, y + barH); ctx.lineTo(sx + 16 + barH, y); ctx.lineTo(sx + barH, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();

  // headline
  y += barH + 90;
  ctx.fillStyle = C.ink;
  ctx.font = '400 58px "Abril Fatface", Georgia, serif';
  for (const l of wrap(ctx, v.headline, maxW, 3)) { ctx.fillText(l, x0, y); y += 70; }

  // gift quote
  y += 20;
  ctx.font = 'italic 400 36px "Lora", Georgia, serif';
  ctx.fillStyle = "#5A0B16";
  for (const l of wrap(ctx, `“${v.description}”`, maxW, 3)) { ctx.fillText(l, x0, y); y += 48; }

  // sentence
  y += 24;
  ctx.font = '600 24px "Josefin Sans", Arial, sans-serif';
  ctx.fillStyle = C.pine;
  for (const l of wrap(ctx, `SENTENCE: ${v.sentence}`.toUpperCase(), maxW, 2)) { ctx.fillText(l, x0, y); y += 36; }

  // signature
  ctx.fillStyle = "#B3202F";
  ctx.font = '400 104px "Festive", cursive';
  ctx.textAlign = "right";
  ctx.fillText("— Santa", cx + cw - 70, cy + ch - 60);

  // site URL
  ctx.textAlign = "center";
  ctx.fillStyle = C.goldSoft;
  ctx.font = '600 24px "Josefin Sans", Arial, sans-serif';
  ctx.fillText(siteUrl.replace(/^https?:\/\//, ""), W / 2, H - 58);

  return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error("canvas"))), "image/png"));
}
