// Shared text helpers. Christmas Twinkle doesn't ship an underscore glyph, so any
// user-entered text that reaches a heading could render a tofu or placeholder.
// Convert underscores to spaces (and collapse any runs of whitespace) before display.
export function cleanHeading(s) {
  if (s == null) return "";
  return String(s).replace(/_/g, " ").replace(/\s+/g, " ").trim();
}
