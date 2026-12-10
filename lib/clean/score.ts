import type { Contact } from "./types";
import { validDate } from "./normalise";
export function scoreContact(
  contact: Pick<Contact, "emailValid" | "phoneValid" | "title" | "company" | "lastContacted">,
  asOf: string,
) {
  let score =
    (contact.emailValid ? 25 : 0) +
    (contact.phoneValid ? 15 : 0) +
    (contact.title ? 10 : 0) +
    (contact.company ? 10 : 0);
  const title = contact.title.toLowerCase();
  score += /\b(founder|co-founder|ceo|chief executive)\b/.test(title)
    ? 20
    : /\b(director|head|vp|vice president)\b/.test(title)
      ? 15
      : /\bmanager\b/.test(title)
        ? 10
        : 0;
  if (validDate(contact.lastContacted)) {
    const days = (Date.parse(asOf) - Date.parse(contact.lastContacted)) / 86400000;
    score +=
      days >= 0 && days <= 30
        ? 20
        : days > 30 && days <= 90
          ? 10
          : days > 90 && days <= 180
            ? 5
            : 0;
  }
  return { score, tier: (score >= 75 ? "A" : score >= 50 ? "B" : "C") as Contact["tier"] };
}
