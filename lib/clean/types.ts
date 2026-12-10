export const fields = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "title",
  "company",
  "country",
  "lastContacted",
] as const;
export type Field = (typeof fields)[number];
export type Values = Record<Field, string>;
export type Change = { row: number; field: Field; before: string; after: string; reason: string };
export type Contact = Values & {
  id: string;
  sourceRows: number[];
  emailValid: boolean;
  phoneValid: boolean;
  flags: string[];
  score: number;
  tier: "A" | "B" | "C";
  domain: string;
  industry: string;
  size: string;
  confidence: string;
};
export type MergeGroup = { rows: number[]; reasons: string[]; kept: Values };
export type Enrichment = {
  domain: string;
  displayName: string;
  industry: string;
  size: string;
  confidence: "low" | "medium" | "high";
};
export type CleanResult = {
  before: Values[];
  contacts: Contact[];
  changes: Change[];
  mergeGroups: MergeGroup[];
  domains: { domain: string; companyName?: string }[];
  stats: {
    rowsIn: number;
    rowsOut: number;
    duplicatesMerged: number;
    fieldsFixed: number;
    invalidEmails: number;
    enrichedCompanies: number;
  };
  asOf: string;
};
export const labels: Record<Field, string> = {
  firstName: "First name",
  lastName: "Last name",
  email: "Email",
  phone: "Phone",
  title: "Job title",
  company: "Company",
  country: "Country",
  lastContacted: "Last contacted",
};
