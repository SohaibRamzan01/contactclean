import { describe, expect, it } from "vitest";
import { exportCsv, mapHeaders, parseCsv, readContacts } from "@/lib/clean/csv";
import { countryName, nameCase, normalisePhone } from "@/lib/clean/normalise";
import { jaroWinkler } from "@/lib/clean/similarity";
import { cleanCsv, applyEnrichment } from "@/lib/clean/pipeline";
import { scoreContact } from "@/lib/clean/score";
import { freeMail, mostCommon } from "@/lib/clean/dedupe";
import samples from "@/data/samples/lists.json";
import recorded from "@/data/recorded/lists.json";

describe("RFC 4180 CSV", () => {
  it("handles BOM, CRLF, quoted commas, escaped quotes, embedded newlines and empty trailing cells", () => {
    expect(
      parseCsv('\uFEFFname,note,extra\r\n"Vale, Nora","Said ""hello""\r\nNext line",\r\n'),
    ).toEqual([
      ["name", "note", "extra"],
      ["Vale, Nora", 'Said "hello"\r\nNext line', ""],
    ]);
  });
  it.each([
    'name,email\n"Nora,x',
    'name,email\nNo"ra,x',
    'name,email\n"Nora"oops,x',
    "name,email\nNora,x,y",
    "name,email",
  ])("rejects malformed records: %s", (csv) => expect(() => parseCsv(csv)).toThrow());
  it("caps rows and UTF-8 bytes", () => {
    expect(() => parseCsv("name\n" + "Nora\n".repeat(301))).toThrow("300");
    expect(() => parseCsv("name\n" + "é".repeat(100001))).toThrow("200 KB");
    expect(parseCsv("name\n" + "Nora\n".repeat(300))).toHaveLength(301);
  });
  it("maps common and fuzzy headers without guessing unrelated ones", () => {
    expect(
      mapHeaders(["E-mail", "email address", "Surname", "Mobile", "Counrty", "random notes"]),
    ).toEqual(["email", "email", "lastName", "phone", "country", null]);
    expect(() => readContacts("email,E-mail\na@example.com,b@example.com")).toThrow("same field");
    expect(() => readContacts("notes\nhello")).toThrow("No contact columns");
  });
  it("round-trips exported data with commas, quotes, and newlines", () => {
    const values = readContacts(
      'firstName,lastName,email,company\nNora,Vale,nora@example.com,"Morrow, ""Studio""\nNorth"',
    );
    expect(readContacts(exportCsv(values))).toEqual(values);
  });
  it("neutralises formula injection including leading whitespace, while preserving E.164 phones", () => {
    const values = readContacts(
      'name,email,phone\n" =HYPERLINK(""x"")",a@example.com,+447700900100',
    );
    const exported = exportCsv(values);
    expect(exported).toContain("' =HYPERLINK");
    expect(readContacts(exported)[0].phone).toBe("+447700900100");
  });
});
describe("normalisation", () => {
  it.each([
    ["jOHN o'brien", "John O'Brien"],
    ["MCDONALD", "McDonald"],
    ["aNNa-mARIE", "Anna-Marie"],
    ["ÉLODIE", "Élodie"],
  ])("cases %s", (input, output) => expect(nameCase(input)).toBe(output));
  it.each([
    ["UK", "United Kingdom"],
    ["gb", "United Kingdom"],
    ["USA", "United States"],
    ["PK", "Pakistan"],
    ["de", "Germany"],
    ["AU", "Australia"],
  ])("maps country %s", (input, output) => expect(countryName(input)).toBe(output));
  it.each([
    ["07700 900100", "UK", "+447700900100"],
    ["+1 (415) 555-0100", "USA", "+14155550100"],
    ["415-555-0100", "US", "+14155550100"],
    ["0300 1234567", "PK", "+923001234567"],
    ["030 55501000", "DE", "+493055501000"],
    ["0415 550100", "AU", "+61415550100"],
    ["0044 7700 900100", "", "+447700900100"],
  ])("normalises %s in %s", (phone, country, output) =>
    expect(normalisePhone(phone, country)).toEqual({ value: output, valid: true }),
  );
  it.each([
    ["0300 1234567", ""],
    ["123", "US"],
    ["+44 0123456789", "UK"],
    ["+99912345678", ""],
    ["call 1234567890", "US"],
  ])("keeps uncertain phone %s for review", (phone, country) =>
    expect(normalisePhone(phone, country)).toEqual({ value: phone, valid: false }),
  );
  it("splits full names, strips junk, validates email, and audits every changed cell", () => {
    const result = cleanCsv(
      'Full Name,E-mail,Job title,Country,Phone\n" jOHN o\'brien ", BAD@EMAIL ,n/a,gb,07700900100',
      "2026-12-10",
    );
    expect(result.contacts[0]).toMatchObject({
      firstName: "John",
      lastName: "O'Brien",
      email: "bad@email",
      title: "",
      country: "United Kingdom",
      flags: ["Invalid email"],
    });
    expect(result.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "lastName", before: "", after: "O'Brien" }),
      ]),
    );
    expect(result.stats.invalidEmails).toBe(1);
  });
  it("flags invalid and ambiguous dates without inventing them", () => {
    const result = cleanCsv("name,last contacted\nNora Vale,2026-02-30\nElias Mercer,12/01/2026");
    expect(result.contacts.every((c) => c.flags.some((f) => f.startsWith("Date needs")))).toBe(
      true,
    );
  });
});
describe("Jaro-Winkler and merges", () => {
  it("matches reference examples and boundary cases", () => {
    expect(jaroWinkler("MARTHA", "MARHTA")).toBeCloseTo(0.9611, 4);
    expect(jaroWinkler("DIXON", "DICKSONX")).toBeCloseTo(0.8133, 4);
    expect(jaroWinkler("", "a")).toBe(0);
    expect(jaroWinkler("a", "a")).toBe(1);
    expect(jaroWinkler("abc", "xyz")).toBe(0);
  });
  it("merges transitively by email then phone, keeping complete fields and latest valid date", () => {
    const r = cleanCsv(
      "name,email,phone,country,title,company,last contacted\nNora Vale,NORA@brightforge.example,07700900100,UK,CEO,,2026-10-01\nNora Vale,nora@brightforge.example,07700900101,gb,,Brightforge,2026-11-01\nNora Vale,other@brightforge.example,+447700900101,UK,Founder,Brightforge,2026-12-01",
      "2026-12-10",
    );
    expect(r.contacts).toHaveLength(1);
    expect(r.contacts[0]).toMatchObject({
      company: "Brightforge",
      title: "Founder",
      lastContacted: "2026-12-01",
      sourceRows: [1, 2, 3],
    });
    expect(r.mergeGroups[0].reasons).toEqual(expect.arrayContaining(["Same email", "Same phone"]));
    expect(r.changes.some((c) => c.reason === "Kept latest valid contact date from merge")).toBe(
      true,
    );
  });
  it("uses fuzzy names only at the same company domain and never groups blank identifiers", () => {
    const r = cleanCsv(
      "name,email\nElias Mercer,one@kestrel-labs.example\nElias Mercar,two@kestrel-labs.example\nElias Mercer,other@brightforge.example\nElias Mercer,a@gmail.example\nElias Mercer,b@gmail.example\nNora Vale,\nNora Vale,",
    );
    expect(r.stats.duplicatesMerged).toBe(1);
    expect(r.mergeGroups[0].reasons).toContain("Similar name at same company");
    expect(freeMail("gmail.com")).toBe(true);
    expect(freeMail("outlook.example")).toBe(true);
    expect(freeMail("brightforge.example")).toBe(false);
  });
});
describe("scores and enrichment", () => {
  const base = {
    emailValid: true,
    phoneValid: true,
    title: "CEO",
    company: "Brightforge",
    lastContacted: "2026-12-01",
  };
  it("scores completeness, seniority and recency with explicit tier thresholds", () => {
    expect(scoreContact(base, "2026-12-10")).toEqual({ score: 100, tier: "A" });
    expect(scoreContact({ ...base, title: "Director", lastContacted: "" }, "2026-12-10")).toEqual({
      score: 75,
      tier: "A",
    });
    expect(scoreContact({ ...base, title: "", lastContacted: "" }, "2026-12-10")).toEqual({
      score: 50,
      tier: "B",
    });
    expect(
      scoreContact({ ...base, title: "", company: "", lastContacted: "2027-01-01" }, "2026-12-10"),
    ).toEqual({ score: 40, tier: "C" });
    expect(
      scoreContact({ ...base, title: "Manager", lastContacted: "2026-10-01" }, "2026-12-10").score,
    ).toBe(80);
  });
  it("does not apply unrequested domains or count unknown inferences as enrichment", () => {
    const r = cleanCsv("name,email\nNora Vale,nora@brightforge.example");
    const enriched = applyEnrichment(r, [
      {
        domain: "other.example",
        displayName: "Other",
        industry: "unknown",
        size: "unknown",
        confidence: "low",
      },
      {
        domain: "brightforge.example",
        displayName: "unknown",
        industry: "unknown",
        size: "unknown",
        confidence: "low",
      },
    ]);
    expect(enriched.stats.enrichedCompanies).toBe(0);
    expect(enriched.contacts[0].company).toBe("");
  });
  it("audits inferred company fills and exports enrichment, scores and lineage", () => {
    const r = applyEnrichment(cleanCsv("name,email\nNora Vale,nora@brightforge.example"), [
      {
        domain: "brightforge.example",
        displayName: "Brightforge",
        industry: "Manufacturing",
        size: "unknown",
        confidence: "low",
      },
    ]);
    expect(r.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          field: "company",
          after: "Brightforge",
          reason: "Company name inferred from domain (review before import)",
        }),
      ]),
    );
    const [headers, row] = parseCsv(exportCsv(r.contacts));
    expect(headers).toContain("industry");
    expect(headers).toContain("score");
    expect(headers).toContain("sourceRows");
    expect(row[headers.indexOf("industry")]).toBe("Manufacturing");
    expect(row[headers.indexOf("sourceRows")]).toBe("1");
  });
});
describe("sample integrity", () => {
  it.each(samples)("computes the recorded deterministic output for $id", (s) => {
    const r = cleanCsv(s.csv, "2026-12-10");
    const fixture = recorded[s.id as keyof typeof recorded];
    expect(r.stats.rowsIn).toBe(s.id === "trade-show" ? 60 : 30);
    expect(r.stats.duplicatesMerged).toBeGreaterThan(0);
    expect(fixture.recorded).toBe("placeholder");
    expect(fixture.output.changes.slice(0, r.changes.length)).toEqual(r.changes);
    expect(fixture.output.stats.fieldsFixed).toBe(
      new Set(fixture.output.changes.map((c) => `${c.row}:${c.field}`)).size,
    );
    expect(r.contacts.every((c) => !c.domain || c.domain.endsWith(".example"))).toBe(true);
  });
});

describe("merge consensus", () => {
  it("keeps the value most rows agree on, and the earliest on a tie", () => {
    expect(mostCommon(["Jonah", "Jonha"])).toBe("Jonah");
    expect(mostCommon(["Jonha", "Jonah", "jonah"])).toBe("Jonah");
    expect(mostCommon([])).toBe("");
  });

  it("does not let a typo duplicate rename the merged contact", () => {
    const csv = [
      "First Name,Surname,E-mail,Organisation",
      "Jonah,Reed,jonah.reed@fernbridge.example,Fernbridge Consulting",
      "Jonha,Reed,j.reed@fernbridge.example,Fernbridge Consulting",
    ].join("\r\n");
    const result = cleanCsv(csv, "2026-12-10");
    expect(result.contacts).toHaveLength(1);
    expect(result.contacts[0].firstName).toBe("Jonah");
  });
});
