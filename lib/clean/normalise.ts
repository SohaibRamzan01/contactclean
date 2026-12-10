import { fields, type Contact, type Values, type Change } from "./types";
export const stripJunk = (value: string) =>
  /^(?:n\/?a|none|null|undefined|test|unknown|-+)$/i.test(value.trim()) ? "" : value.trim();
export function nameCase(value: string) {
  return value
    .toLowerCase()
    .replace(/(^|[\s'’\-])\p{L}/gu, (s) => s.toUpperCase())
    .replace(/\bMc(\p{L})/gu, (_, c: string) => `Mc${c.toUpperCase()}`);
}
const countries: Record<string, string> = {
  uk: "United Kingdom",
  gb: "United Kingdom",
  gbr: "United Kingdom",
  "united kingdom": "United Kingdom",
  britain: "United Kingdom",
  "great britain": "United Kingdom",
  us: "United States",
  usa: "United States",
  "united states": "United States",
  "united states of america": "United States",
  pk: "Pakistan",
  pak: "Pakistan",
  pakistan: "Pakistan",
  de: "Germany",
  deu: "Germany",
  germany: "Germany",
  deutschland: "Germany",
  au: "Australia",
  aus: "Australia",
  australia: "Australia",
  ca: "Canada",
  canada: "Canada",
  fr: "France",
  france: "France",
  in: "India",
  india: "India",
  ae: "United Arab Emirates",
  uae: "United Arab Emirates",
  "united arab emirates": "United Arab Emirates",
};
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const isoCodes =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  );
for (const code of isoCodes) {
  const name = countries[code.toLowerCase()] ?? regionNames.of(code)!;
  countries[code.toLowerCase()] = name;
  countries[name.toLowerCase()] = name;
}
export const countryName = (value: string) => countries[value.trim().toLowerCase()] ?? value.trim();
export const validEmail = (value: string) =>
  /^[^\s@,;]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(value);
const rules: Record<string, { code: string; min: number; max: number }> = {
  "United Kingdom": { code: "44", min: 10, max: 10 },
  "United States": { code: "1", min: 10, max: 10 },
  Pakistan: { code: "92", min: 10, max: 10 },
  Germany: { code: "49", min: 7, max: 11 },
  Australia: { code: "61", min: 9, max: 9 },
};
export function normalisePhone(value: string, country: string): { value: string; valid: boolean } {
  if (!value) return { value, valid: false };
  if (!/^[+\d\s().\-/]+$/.test(value)) return { value, valid: false };
  const international = value.startsWith("+") || value.startsWith("00");
  let digits = value.replace(/\D/g, "");
  if (value.startsWith("00")) digits = digits.slice(2);
  if (international) {
    const rule = Object.values(rules).find((r) => digits.startsWith(r.code));
    const national = rule ? digits.slice(rule.code.length) : "";
    if (
      rule &&
      national.length >= rule.min &&
      national.length <= rule.max &&
      /^[1-9]/.test(national)
    )
      return { value: `+${digits}`, valid: true };
    return { value, valid: false };
  }
  const rule = rules[countryName(country)];
  if (!rule) return { value, valid: false };
  if (rule.code === "1" && digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  else if (rule.code !== "1") digits = digits.replace(/^0/, "");
  if (digits.length < rule.min || digits.length > rule.max || !/^[1-9]/.test(digits))
    return { value, valid: false };
  return { value: `+${rule.code}${digits}`, valid: true };
}
export function normaliseDate(value: string) {
  if (!value) return "";
  // Ambiguous slash dates remain unchanged and are flagged for review.
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(value);
  if (!match) return value;
  const date = `${match[1]}-${match[2]}-${match[3]}`;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date
    ? date
    : value;
}
export const validDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
export function normalise(
  values: Values,
  index: number,
  splitName = false,
): { contact: Contact; changes: Change[] } {
  const clean = Object.fromEntries(fields.map((f) => [f, stripJunk(values[f])])) as Values;
  if (splitName && !clean.lastName) {
    const [first, ...last] = clean.firstName.split(/\s+/);
    clean.firstName = first;
    clean.lastName = last.join(" ");
  }
  clean.firstName = nameCase(clean.firstName);
  clean.lastName = nameCase(clean.lastName);
  clean.email = clean.email.toLowerCase();
  clean.country = countryName(clean.country);
  const phone = normalisePhone(clean.phone, clean.country);
  clean.phone = phone.value;
  clean.lastContacted = normaliseDate(clean.lastContacted);
  const changes = fields
    .filter((f) => values[f] !== clean[f])
    .map((field) => ({
      row: index + 1,
      field,
      before: values[field],
      after: clean[field],
      reason: !clean[field]
        ? "Removed a junk value"
        : field === "firstName" || field === "lastName"
          ? splitName
            ? "Split full name and fixed name casing"
            : "Fixed name casing"
          : field === "email"
            ? "Trimmed and lowercased email"
            : field === "phone"
              ? "Standardised phone format"
              : field === "country"
                ? "Mapped country name"
                : "Trimmed whitespace or standardised date",
    }));
  const flags = [
    clean.email && !validEmail(clean.email) ? "Invalid email" : "",
    clean.phone && !phone.valid ? "Phone needs review" : "",
    clean.country && !Object.values(countries).includes(clean.country)
      ? "Country needs review"
      : "",
    clean.lastContacted && !validDate(clean.lastContacted)
      ? "Date needs review (use YYYY-MM-DD)"
      : "",
  ].filter(Boolean);
  return {
    contact: {
      ...clean,
      id: `contact-${index + 1}`,
      sourceRows: [index + 1],
      emailValid: validEmail(clean.email),
      phoneValid: phone.valid,
      flags,
      score: 0,
      tier: "C",
      domain: validEmail(clean.email) ? clean.email.split("@")[1] : "",
      industry: "unknown",
      size: "unknown",
      confidence: "unknown",
    },
    changes,
  };
}
