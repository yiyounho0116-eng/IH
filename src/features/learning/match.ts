/** Word-level comparison between a target sentence and what speech recognition heard. */

export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .split(/[\s-]+/)
    .filter(Boolean);
}

export type WordMatch = { word: string; heard: boolean };

/**
 * Marks which target words were recognised, in order (longest common subsequence).
 * This measures recognition overlap, not pronunciation quality.
 */
export function matchWords(target: string, heard: string): { words: WordMatch[]; ratio: number } {
  const display = target.split(/\s+/).filter(Boolean);
  const t = display.map((w) => normalizeWords(w).join(""));
  const h = normalizeWords(heard);
  const dp: number[][] = Array.from({ length: t.length + 1 }, () => new Array(h.length + 1).fill(0));
  for (let i = t.length - 1; i >= 0; i--) {
    for (let j = h.length - 1; j >= 0; j--) {
      dp[i][j] = t[i] && t[i] === h[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const matched = new Set<number>();
  let i = 0;
  let j = 0;
  while (i < t.length && j < h.length) {
    if (t[i] && t[i] === h[j]) {
      matched.add(i);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const countable = t.filter(Boolean).length || 1;
  return { words: display.map((word, k) => ({ word, heard: matched.has(k) })), ratio: matched.size / countable };
}

/** Accepts an answer for a blank, ignoring case, punctuation and extra spaces. */
export function isBlankCorrect(input: string, answer: string, accept: string[] = []): boolean {
  const norm = (s: string) => normalizeWords(s).join(" ");
  const v = norm(input);
  return v.length > 0 && [answer, ...accept].some((a) => norm(a) === v);
}
