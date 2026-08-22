// Small dependency-free unique id generator (URL-safe).
export function uid(prefix = "o"): string {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}${r}`;
}
