import { GitFork } from "lucide-react";
import { app } from "@/lib/lab/config";
import { Button } from "@/components/ui/button";
import { Section } from "./section";

export function UnderTheHood({
  steps,
  stack = ["Next.js", "TypeScript", "Gemini", "Zod", "Tailwind CSS"],
}: {
  steps: {
    title: string;
    description: string;
  }[];
  stack?: string[];
}) {
  return (
    <Section id="how" className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Under the hood.
          <br />
          <span className="text-muted-foreground">Every step, in the open.</span>
        </h2>
        <div className="mt-6 flex flex-wrap gap-2">
          {stack.map((item) => (
            <span
              key={item}
              className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground"
            >
              {item}
            </span>
          ))}
        </div>
        <Button asChild variant="ghost" className="mt-5 min-h-11 px-0">
          <a href={app.repoUrl}>
            <GitFork aria-hidden="true" />
            View the code on GitHub
          </a>
        </Button>
      </div>
      <ol className="divide-y">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-5 py-5 first:pt-0">
            <span className="pt-1 font-mono text-xs text-ok">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h3 className="font-medium">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
