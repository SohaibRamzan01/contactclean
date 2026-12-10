export function jaroWinkler(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const distance = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const am = Array(a.length).fill(false),
    bm = Array(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - distance); j < Math.min(b.length, i + distance + 1); j++) {
      if (!bm[j] && a[i] === b[j]) {
        am[i] = true;
        bm[j] = true;
        matches++;
        break;
      }
    }
  }
  if (!matches) return 0;
  const aa = [...a].filter((_, i) => am[i]),
    bb = [...b].filter((_, i) => bm[i]);
  const transpositions = aa.filter((c, i) => c !== bb[i]).length / 2;
  const jaro = (matches / a.length + matches / b.length + (matches - transpositions) / matches) / 3;
  let prefix = 0;
  while (prefix < Math.min(4, a.length, b.length) && a[prefix] === b[prefix]) prefix++;
  return jaro > 0.7 ? jaro + prefix * 0.1 * (1 - jaro) : jaro;
}
