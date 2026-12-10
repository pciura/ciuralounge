/** Little words that stay lower-case inside a name ("Sex in Tokyo", "Crème de Cassis"). */
const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "de", "del", "for", "in", "of", "on", "or", "the", "to", "with", "y"]);

/**
 * Capitalizes each word of a name: "blanco tequila" → "Blanco Tequila",
 * "super juice (pseudo lime)" → "Super Juice (Pseudo Lime)". Only ever raises a
 * first letter, so brand spellings like "DeKuyper" or "St-Germain" stay as typed.
 * Little words stay small unless they start the name or a bracket.
 */
export function titleCase(name: string): string {
  const words = name.split(" ");
  return words
    .map((w, i) => {
      const m = w.match(/^([^\p{L}\p{N}]*)(\p{L})(.*)$/u);
      if (!m) return w;
      const [, lead, first, rest] = m as unknown as [string, string, string, string];
      const startsGroup = i === 0 || lead.includes("(") || /[(:]$/.test(words[i - 1] ?? "");
      if (!startsGroup && first === first.toLowerCase() && SMALL.has((first + rest).toLowerCase())) return w;
      return lead + first.toUpperCase() + rest;
    })
    .join(" ");
}
