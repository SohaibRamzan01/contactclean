import { mapHeaders, parseCsv, readContacts } from "./csv";
import { normalise } from "./normalise";
import { dedupe, freeMail } from "./dedupe";
import { scoreContact } from "./score";
import type { CleanResult, Enrichment } from "./types";
export const pipelineSteps = [
  "Parse CSV",
  "Normalise",
  "Find duplicates",
  "Enrich companies",
  "Score leads",
].map((label, i) => ({ id: ["parse", "normalise", "dedupe", "enrich", "score"][i], label }));
export function cleanCsv(csv: string, asOf = new Date().toISOString().slice(0, 10)): CleanResult {
  const before = readContacts(csv);
  const mapping = mapHeaders(parseCsv(csv)[0]);
  const splitName =
    mapping.includes("fullName") && !mapping.includes("firstName") && !mapping.includes("lastName");
  const normalised = before.map((v, i) => normalise(v, i, splitName));
  const merged = dedupe(normalised.map((n) => n.contact));
  const changes = [...normalised.flatMap((n) => n.changes), ...merged.changes];
  const contacts = merged.contacts.map((c) => ({ ...c, ...scoreContact(c, asOf) }));
  const domains = [
    ...new Map(
      contacts
        .filter((c) => c.domain && !freeMail(c.domain))
        .map((c) => [
          c.domain,
          { domain: c.domain, ...(c.company ? { companyName: c.company } : {}) },
        ]),
    ).values(),
  ];
  return {
    before,
    contacts,
    changes,
    mergeGroups: merged.mergeGroups,
    domains,
    asOf,
    stats: {
      rowsIn: before.length,
      rowsOut: contacts.length,
      duplicatesMerged: before.length - contacts.length,
      fieldsFixed: new Set(changes.map((c) => `${c.row}:${c.field}`)).size,
      invalidEmails: normalised.filter((n) => n.contact.email && !n.contact.emailValid).length,
      enrichedCompanies: 0,
    },
  };
}
export function applyEnrichment(result: CleanResult, companies: Enrichment[]): CleanResult {
  const allowed = new Set(result.domains.map((d) => d.domain));
  const lookup = new Map(companies.filter((c) => allowed.has(c.domain)).map((c) => [c.domain, c]));
  const changes = [...result.changes];
  const contacts = result.contacts.map((c) => {
    const e = lookup.get(c.domain);
    if (!e) return c;
    const company = c.company || (e.displayName === "unknown" ? "" : e.displayName);
    if (company !== c.company)
      c.sourceRows.forEach((row) =>
        changes.push({
          row,
          field: "company",
          before: c.company,
          after: company,
          reason: "Company name inferred from domain (review before import)",
        }),
      );
    return {
      ...c,
      industry: e.industry,
      size: e.size,
      confidence: e.confidence,
      company,
      ...scoreContact({ ...c, company }, result.asOf),
    };
  });
  return {
    ...result,
    contacts,
    changes,
    stats: {
      ...result.stats,
      fieldsFixed: new Set(changes.map((c) => `${c.row}:${c.field}`)).size,
      enrichedCompanies: [...lookup.values()].filter(
        (e) => e.displayName !== "unknown" || e.industry !== "unknown" || e.size !== "unknown",
      ).length,
    },
  };
}
