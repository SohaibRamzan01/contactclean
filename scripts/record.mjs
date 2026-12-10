import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { cleanCsv, applyEnrichment, pipelineSteps } = require("./clean-runtime.cjs");

const root = fileURLToPath(new URL("../", import.meta.url));
const name = process.argv[2];
try {
  if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name))
    throw new Error(
      "Usage: node scripts/record.mjs <name> (lowercase letters, digits and hyphens)",
    );
  const samples = JSON.parse(
    await readFile(path.join(root, "data", "samples", `${name}.json`), "utf8"),
  );
  if (!Array.isArray(samples) || !samples.length)
    throw new Error("The samples file must be a non-empty array.");
  const results = Object.create(null);
  for (const sample of samples) {
    if (typeof sample.id !== "string" || !sample.id || Object.hasOwn(results, sample.id))
      throw new Error("Every sample needs a unique, non-empty string id.");
    const cleaned = cleanCsv(sample.csv);
    if (cleaned.domains.length > 40)
      throw new Error("Recording supports at most 40 company domains per sample.");
    const input = { domains: cleaned.domains };
    const response = await fetch("http://localhost:3000/api/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(40_000),
    });
    const result = await response.json();
    if (!response.ok || result.error)
      throw new Error(`${sample.id}: ${result.error?.message ?? `HTTP ${response.status}`}`);
    if (
      result.mode !== "live" ||
      !Array.isArray(result.steps) ||
      typeof result.totalMs !== "number" ||
      typeof result.model !== "string" ||
      !Object.hasOwn(result, "output")
    )
      throw new Error(`${sample.id}: invalid run response`);
    results[sample.id] = {
      ...result,
      mode: "sample",
      steps: pipelineSteps.map((step) => ({
        ...step,
        ms: result.steps.filter((s) => s.id === step.id).reduce((sum, s) => sum + s.ms, 0),
      })),
      output: applyEnrichment(cleaned, result.output.companies),
    };
    console.log(`Recorded ${sample.id} (${result.totalMs} ms)`);
  }
  await mkdir(path.join(root, "data", "recorded"), { recursive: true });
  await writeFile(
    path.join(root, "data", "recorded", `${name}.json`),
    `${JSON.stringify(results, null, 2)}\n`,
  );
  console.log(`Saved data/recorded/${name}.json`);
} catch (error) {
  console.error(`Recording stopped: ${error instanceof Error ? error.message : "Unknown error"}`);
  console.error(
    "Start the dev server at http://localhost:3000 and configure GEMINI_API_KEY before recording.",
  );
  process.exitCode = 1;
}
