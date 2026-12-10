import { fields, type Change, type Contact, type MergeGroup, type Values } from "./types";
import { jaroWinkler } from "./similarity";
import { validDate, validEmail, normalisePhone } from "./normalise";
export const freeMail = (domain: string) =>
  /^(?:gmail|googlemail|outlook|yahoo|hotmail|live|icloud|aol|proton|protonmail)(?:\.[a-z]+)+$/i.test(
    domain,
  );
/** Fields where a merge keeps the value most rows agree on, so a one-off typo never wins. */
const consensusFields = new Set<string>(["firstName", "lastName", "company"]);

/** Most frequent value (case-insensitive); ties go to the earliest row. */
export function mostCommon(values: string[]): string {
  const counts = new Map<string, { value: string; count: number; first: number }>();
  values.forEach((value, index) => {
    const key = value.toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count++;
    else counts.set(key, { value, count: 1, first: index });
  });
  return (
    [...counts.values()].sort((a, b) => b.count - a.count || a.first - b.first)[0]?.value ?? ""
  );
}

export function dedupe(contacts: Contact[]) {
  const parent = contacts.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])));
  const links: { a: number; b: number; reason: string }[] = [];
  const link = (a: number, b: number, reason: string) => {
    links.push({ a, b, reason });
    parent[root(b)] = root(a);
  };
  for (const [field, reason] of [
    ["email", "Same email"],
    ["phone", "Same phone"],
  ] as const) {
    const seen = new Map<string, number>();
    contacts.forEach((contact, i) => {
      const key = contact[field];
      if (!key || !(field === "email" ? contact.emailValid : contact.phoneValid)) return;
      const previous = seen.get(key);
      if (previous !== undefined) link(previous, i, reason);
      else seen.set(key, i);
    });
  }
  for (let a = 0; a < contacts.length; a++)
    for (let b = a + 1; b < contacts.length; b++) {
      const x = contacts[a],
        y = contacts[b];
      const nameX = `${x.firstName} ${x.lastName}`.trim().toLowerCase(),
        nameY = `${y.firstName} ${y.lastName}`.trim().toLowerCase();
      if (
        x.domain &&
        x.domain === y.domain &&
        !freeMail(x.domain) &&
        nameX.length >= 5 &&
        nameY.length >= 5 &&
        x.lastName &&
        y.lastName &&
        jaroWinkler(nameX, nameY) >= 0.92
      )
        link(a, b, "Similar name at same company");
    }
  const groups = new Map<number, Contact[]>();
  contacts.forEach((c, i) => groups.set(root(i), [...(groups.get(root(i)) ?? []), c]));
  const mergeGroups: MergeGroup[] = [],
    changes: Change[] = [];
  const merged = [...groups.entries()].map(([key, group]) => {
    const contact = { ...group[0], sourceRows: group.flatMap((c) => c.sourceRows) };
    for (const field of fields) {
      const candidates = group.map((c) => c[field]).filter(Boolean);
      const quality = (s: string) =>
        field === "email"
          ? (validEmail(s) ? 1000 : 0) + s.length
          : field === "phone"
            ? (normalisePhone(s, contact.country).valid ? 1000 : 0) + s.length
            : s.length;
      const best =
        field === "lastContacted"
          ? (candidates.filter(validDate).sort().at(-1) ?? candidates[0] ?? "")
          : consensusFields.has(field)
            ? mostCommon(candidates)
            : (candidates.sort((a, b) => quality(b) - quality(a))[0] ?? "");
      contact[field] = best;
      if (group.length > 1)
        group.forEach((c) => {
          if (c[field] !== best)
            changes.push({
              row: c.sourceRows[0],
              field,
              before: c[field],
              after: best,
              reason:
                field === "lastContacted"
                  ? "Kept latest valid contact date from merge"
                  : "Kept most complete value from merge",
            });
        });
    }
    contact.emailValid = validEmail(contact.email);
    contact.phoneValid = normalisePhone(contact.phone, contact.country).valid;
    contact.domain = contact.emailValid ? contact.email.split("@")[1] : "";
    contact.flags = [...new Set(group.flatMap((c) => c.flags))].filter(
      (f) =>
        !(f === "Invalid email" && contact.emailValid) &&
        !(f === "Phone needs review" && contact.phoneValid) &&
        !(f.startsWith("Date needs") && validDate(contact.lastContacted)),
    );
    if (group.length > 1)
      mergeGroups.push({
        rows: contact.sourceRows,
        reasons: [...new Set(links.filter((l) => root(l.a) === key).map((l) => l.reason))],
        kept: Object.fromEntries(fields.map((f) => [f, contact[f]])) as Values,
      });
    return contact;
  });
  return { contacts: merged, mergeGroups, changes };
}
