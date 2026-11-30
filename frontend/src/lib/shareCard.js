// Share card renderer. Uses only the two site fonts: Christmas Twinkle (large headings) and Averia Serif (body).
// 1080x1350 canvas, portrait 4:5. Matches the on-site velvet/parchment look.

const W = 1080, H = 1350;
const C = {
  velvetBg: "#2B0810",
  cream: "#FBF4EA",
  gold: "#E8B64C",
  goldSoft: "#E8B64C",
  wine: "#7A1020",
  pine: "#1F4A33",
  red: "#C41E3A",
  ink: "#3A0A12",
};

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function loadImg(src) {
  return new Promise((res, rej) => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => res(img); img.onerror = rej; img.src = src; });
}

function verdictWord(score) {
  if (score >= 9) return "Jolly!";
  if (score >= 7) return "Nice.";
  if (score >= 5) return "Meh.";
  if (score >= 3) return "Hmm.";
  return "Oh dear.";
}

export function reaction(score) {
  if (score >= 9) return "Ho ho ho! Jolly good.";
  if (score >= 7) return "Rather nice, really.";
  if (score >= 5) return "Hmm. We shall see.";
  if (score >= 3) return "Oh dear. Try harder.";
  return "Coal. Just coal.";
}

export async function renderVerdictCard(v, siteUrl) {
  await Promise.all([
    document.fonts.load('400 64px "Christmas Twinkle"'),
    document.fonts.load('italic 400 40px "Averia Serif"'),
    document.fonts.load('400 40px "Averia Serif"'),
    document.fonts.load('700 40px "Averia Serif"'),
  ]).catch(() => {});
  const [checker, santa] = await Promise.all([loadImg("/textures/velvet-checker.png"), loadImg("/images/santa-cutout.png")]);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");

  // velvet checker showcase
  const pat = ctx.createPattern(checker, "repeat");
  ctx.fillStyle = pat; ctx.fillRect(0, 0, W, H);

  // vignette
  const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.45)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // header
  ctx.fillStyle = C.gold;
  ctx.font = '400 40px "Christmas Twinkle", "Averia Serif", Georgia, serif';
  ctx.textAlign = "center";
  ctx.fillText("Secret Santa", W / 2, 90);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(360, 110); ctx.lineTo(720, 110); ctx.stroke();

  // parchment card
  const cx = 80, cy = 170, cw = W - 160, ch = H - 300;
  ctx.save();
  roundRect(ctx, cx, cy, cw, ch, 18);
  ctx.fillStyle = "#F1E3C5";
  ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 32; ctx.shadowOffsetY = 12;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Santa cut-out on the right, cream circle behind
  ctx.save();
  ctx.beginPath(); ctx.arc(cx + cw - 190, cy + 220, 170, 0, Math.PI * 2);
  ctx.fillStyle = C.cream; ctx.fill();
  ctx.restore();
  ctx.drawImage(santa, cx + cw - 330, cy + 60, 320, 420);

  // Verdict word + score
  ctx.textAlign = "left";
  const x0 = cx + 60;
  let y = cy + 110;
  ctx.fillStyle = C.pine;
  ctx.font = '400 72px "Christmas Twinkle", "Averia Serif", Georgia, serif';
  ctx.fillText(verdictWord(v.score), x0, y);

  y += 30;
  ctx.fillStyle = C.ink;
  ctx.font = 'italic 400 28px "Averia Serif", Georgia, serif';
  ctx.fillText("Honest Santa says\u2026", x0, y);

  // Score meter
  y += 60;
  const barW = 540, barH = 36;
  ctx.fillStyle = "#EBD6A6"; roundRect(ctx, x0, y, barW, barH, 18); ctx.fill();
  ctx.save();
  roundRect(ctx, x0 + 4, y + 4, Math.max(30, (barW - 8) * (v.score / 10)), barH - 8, 13); ctx.clip();
  ctx.fillStyle = C.cream; ctx.fillRect(x0, y, barW, barH);
  ctx.fillStyle = C.red;
  for (let sx = x0 - 60; sx < x0 + barW + 60; sx += 32) { ctx.beginPath(); ctx.moveTo(sx, y + barH); ctx.lineTo(sx + 16, y + barH); ctx.lineTo(sx + 16 + barH, y); ctx.lineTo(sx + barH, y); ctx.closePath(); ctx.fill(); }
  ctx.restore();

  // headline — Christmas Twinkle 400 40px
  y += barH + 90;
  ctx.fillStyle = C.ink;
  ctx.font = '400 40px "Christmas Twinkle", "Averia Serif", Georgia, serif';
  for (const l of wrap(ctx, v.headline, maxW, 3)) { ctx.fillText(l, x0, y); y += 54; }

  // gift quote — Averia Serif italic
  y += 20;
  ctx.font = 'italic 400 28px "Averia Serif", Georgia, serif';
  ctx.fillStyle = "#5A0B16";
  for (const l of wrap(ctx, `\u201C${v.description}\u201D`, maxW, 3)) { ctx.fillText(l, x0, y); y += 42; }

  // sentence — Averia Serif 700 (sentence case, never upper)
  y += 24;
  ctx.font = '700 22px "Averia Serif", Georgia, serif';
  ctx.fillStyle = C.pine;
  for (const l of wrap(ctx, `Sentence: ${v.sentence}`, maxW, 2)) { ctx.fillText(l, x0, y); y += 32; }

  // signature — Christmas Twinkle 72px
  ctx.fillStyle = "#5A0B16";
  ctx.font = '400 72px "Christmas Twinkle", "Averia Serif", Georgia, serif';
  ctx.textAlign = "right";
  ctx.fillText("\u2014 Santa", cx + cw - 70, cy + ch - 60);

  // site URL — Averia Serif
  ctx.textAlign = "center";
  ctx.fillStyle = C.goldSoft;
  ctx.font = '400 22px "Averia Serif", Georgia, serif';
  ctx.fillText(siteUrl.replace(/^https?:\/\//, ""), W / 2, H - 58);

  // Returns a PNG data URL string (used directly as <img src> and download href).
  return cv.toDataURL("image/png");
}

const maxW = 600;
function wrap(ctx, text, mw, maxLines) {
  const words = String(text || "").split(/\s+/);
  const lines = []; let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width <= mw) line = t;
    else { if (line) lines.push(line); line = w; if (lines.length >= maxLines) break; }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}
