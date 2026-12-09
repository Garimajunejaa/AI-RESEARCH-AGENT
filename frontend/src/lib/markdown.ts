/** Defensive cleanup so stored/older/LLM-written markdown always renders correctly. */
export function normalizeMarkdown(input: string): string {
  let md = (input ?? "").replace(/\r\n/g, "\n").trim();

  // Unwrap a whole-document code fence (```markdown ... ```)
  const fenced = md.match(/^```(?:markdown|md)?\n([\s\S]*?)\n```$/i);
  if (fenced) md = fenced[1];

  const lines = md.split("\n").map((line) =>
    line.trimStart().startsWith("|") ? line.replace(/<br\s*\/?>/gi, "; ") : line.replace(/<br\s*\/?>/gi, "\n"),
  );

  // Tables need a blank line before them to be recognised as tables.
  const out: string[] = [];
  lines.forEach((line, i) => {
    const isRow = line.trimStart().startsWith("|");
    const prev = out[out.length - 1];
    if (isRow && i > 0 && prev !== undefined && prev.trim() !== "" && !prev.trimStart().startsWith("|")) out.push("");
    out.push(line);
  });
  return out.join("\n");
}
