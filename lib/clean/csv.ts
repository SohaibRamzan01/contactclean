import { fields, type Values, type Contact } from "./types";
import { jaroWinkler } from "./similarity";

export const MAX_BYTES = 200_000;
export const MAX_ROWS = 300;

/** RFC 4180 records, including escaped quotes, embedded CRLF, and a UTF-8 BOM. */
export function parseCsv(input: string): string[][] {
  if (new TextEncoder().encode(input).length > MAX_BYTES)
    throw new Error("Choose a CSV smaller than 200 KB.");
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [],
    cell = "",
    quoted = false,
    closed = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
    closed = false;
  };
  const endRow = () => {
    endCell();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else cell += c;
    } else if (c === '"') {
      if (cell || closed) throw new Error("Unexpected quote in CSV. Check the file and try again.");
      quoted = true;
    } else if (c === ",") endCell();
    else if (c === "\r" || c === "\n") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
    } else {
      if (closed) throw new Error("Unexpected text after a closing quote.");
      cell += c;
    }
  }
  if (quoted) throw new Error("A quoted CSV field is missing its closing quote.");
  if (cell || row.length || closed) endRow();
  if (rows.length < 2) throw new Error("Your CSV needs a header and at least one contact.");
  if (rows.length - 1 > MAX_ROWS) throw new Error("Choose a CSV with at most 300 contacts.");
  if (rows.slice(1).some((r) => r.length !== rows[0].length))
    throw new Error("Each CSV row must have the same number of fields as the header.");
  return rows;
}

const aliases: Record<string, string[]> = {
  firstName: ["first name", "firstname", "given name", "forename"],
  lastName: ["last name", "lastname", "surname", "family name"],
  fullName: ["name", "full name", "contact name"],
  email: ["email", "email address", "e mail", "work email"],
  phone: ["phone", "phone number", "mobile", "telephone", "contact number"],
  title: ["title", "job title", "job role", "position", "role"],
  company: ["company", "company name", "organisation", "organization", "business"],
  country: ["country", "country code", "nation"],
  lastContacted: ["last contacted", "last contact", "last contact date", "contacted on"],
};
const headerKey = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export function mapHeaders(headers: string[]) {
  return headers.map((header) => {
    const key = headerKey(header);
    const exact = Object.entries(aliases).find(([, names]) =>
      names.some((n) => headerKey(n) === key),
    );
    if (exact) return exact[0];
    const ranked = Object.entries(aliases)
      .map(([field, names]) => ({
        field,
        score: Math.max(...names.map((n) => jaroWinkler(key, headerKey(n)))),
      }))
      .sort((a, b) => b.score - a.score);
    return ranked[0].score >= 0.92 && ranked[0].score - ranked[1].score >= 0.03
      ? ranked[0].field
      : null;
  });
}

export function readContacts(csv: string): Values[] {
  const [headers, ...rows] = parseCsv(csv);
  const mapping = mapHeaders(headers);
  if (
    !mapping.some((k) => ["email", "phone", "firstName", "lastName", "fullName"].includes(k ?? ""))
  )
    throw new Error("No contact columns found. Include a name, email, or phone header.");
  const mapped = mapping.filter(Boolean);
  if (new Set(mapped).size !== mapped.length)
    throw new Error("Two headers map to the same field. Keep one column per contact field.");
  return rows.map((row) => {
    const values = Object.fromEntries(fields.map((field) => [field, ""])) as Values;
    mapping.forEach((field, i) => {
      if (field && field !== "fullName") values[field as keyof Values] = row[i];
    });
    const full = mapping.indexOf("fullName");
    if (full >= 0 && !values.firstName && !values.lastName) {
      // Retain the complete source string; splitting is audited in normalisation.
      values.firstName = row[full];
    }
    return values;
  });
}

/** Neutralise spreadsheet formula injection at the export boundary. */
export function exportCsv(rows: Values[] | Contact[]): string {
  const quote = (value: string) => {
    const safe =
      /^[\s]*[=+\-@\t\r]/.test(value) && !/^\+[1-9]\d{6,14}$/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const extra =
    rows.length && "score" in rows[0]
      ? (["industry", "size", "confidence", "score", "tier", "sourceRows"] as const)
      : [];
  const columns = [...fields, ...extra];
  return [
    columns.join(","),
    ...rows.map((row) =>
      columns
        .map((field) => {
          const value = (row as unknown as Record<string, unknown>)[field];
          return quote(Array.isArray(value) ? value.join("; ") : String(value ?? ""));
        })
        .join(","),
    ),
  ].join("\r\n");
}
