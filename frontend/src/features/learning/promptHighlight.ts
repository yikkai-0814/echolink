/**
 * Splits a prompt around the word to highlight, e.g.
 *   "Find the papaya", "papaya"  ->  ["Find the ", "papaya", ""]
 *   "Cari epal", "epal"          ->  ["Cari ", "epal", ""]
 * Pure (unit-tested in learning.test.ts). Case-insensitive; the text keeps
 * its own spelling. Returns null when there is nothing to highlight, so the
 * prompt is simply shown as plain text.
 */
export function splitPrompt(text: string, word: string | undefined): [string, string, string] | null {
  if (!word) return null;
  const at = text.toLowerCase().lastIndexOf(word.toLowerCase());
  if (at < 0) return null;
  return [text.slice(0, at), text.slice(at, at + word.length), text.slice(at + word.length)];
}
