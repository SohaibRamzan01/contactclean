import type { ReactNode } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section } from "./section";

export function Hero({
  eyebrow,
  title,
  subtitle,
  primaryCta = "Try the demo",
  secondaryCta = "How it works",
  visual,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  primaryCta?: string;
  secondaryCta?: string;
  visual?: ReactNode;
}) {
  return (
    <Section className="grid items-center gap-12 pb-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
      <div className="min-w-0">
        {eyebrow && <p className="mb-6 text-sm font-medium text-muted-foreground">{eyebrow}</p>}
        <h1 className="max-w-[14ch] text-5xl leading-[1.06] font-semibold tracking-[-0.035em] sm:text-6xl lg:text-7xl">
          {title}
        </h1>
        <p className="mt-6 max-w-[44ch] text-base leading-7 text-muted-foreground sm:text-lg">
          {subtitle}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild className="min-h-12 px-5">
            <a href="#try">
              {primaryCta}
              <ArrowDown aria-hidden="true" />
            </a>
          </Button>
          <Button asChild variant="ghost" className="min-h-12 px-4">
            <a href="#how">
              {secondaryCta}
              <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
      </div>
      {visual && <div className="min-w-0">{visual}</div>}
    </Section>
  );
}
