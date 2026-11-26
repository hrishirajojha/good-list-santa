const LOCALES = { INR: "en-IN", USD: "en-US", GBP: "en-GB", EUR: "en-IE" };

export function money(amount, currency) {
  try {
    return new Intl.NumberFormat(LOCALES[currency] || "en-GB", {
      style: "currency",
      currency: currency || "INR",
      maximumFractionDigits: Number(amount) % 1 === 0 ? 0 : 2,
    }).format(Number(amount));
  } catch {
    return `${amount}`;
  }
}

export function niceDate(ymd) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function shortDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function daysUntil(ymd) {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(y, m - 1, d).setHours(0, 0, 0, 0);
  const n = new Date().setHours(0, 0, 0, 0);
  return Math.round((t - n) / 86400000);
}

export function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many || one + "s"}`;
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
