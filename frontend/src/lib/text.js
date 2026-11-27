// Shared text helpers. Last Christmas renders a swash in place of an underscore
// inside a word, so any user-entered text that reaches a Last Christmas heading
// should swap underscores for spaces first.
export function cleanHeading(s) {
  return String(s == null ? "" : s).replace(/_/g, " ");
}
