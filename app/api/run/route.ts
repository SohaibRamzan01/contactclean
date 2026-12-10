import { handleRun } from "@/lib/lab/api";
import { generateJson } from "@/lib/lab/gemini";
import { enrichmentInput, enrichmentOutput, enrichmentSystem } from "@/lib/clean/prompts";
import { AiError } from "@/lib/lab/gemini";
export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleRun({
    req,
    input: enrichmentInput,
    maxBytes: 24_000,

    run: async (data, timer) => {
      if (!data.domains.length) return { companies: [] };
      const response = await timer.step("enrich", "Enrich companies", () =>
        generateJson({
          schema: enrichmentOutput,
          system: enrichmentSystem,
          prompt: JSON.stringify(data),
          temperature: 0.1,
        }),
      );
      return timer.step("checked", "Validate inferences", async () => {
        const output = enrichmentOutput.parse(response.data);
        const requested = new Set(data.domains.map((d) => d.domain));
        if (
          output.companies.length !== requested.size ||
          new Set(output.companies.map((c) => c.domain)).size !== requested.size ||
          output.companies.some((c) => !requested.has(c.domain))
        )
          throw new AiError(
            "AI_FAILED",
            "Company enrichment was incomplete. Your cleaned contacts are still available.",
          );
        return output;
      });
    },
  });
}
