import { ArrowUpRight } from "lucide-react";
import { app, hireUrl } from "@/lib/lab/config";
import { Button } from "@/components/ui/button";
import { Section } from "./section";

export function CtaFooter() {
  return (
    <footer className="border-t bg-card">
      <Section>
        <p className="text-sm text-muted-foreground">Built by Sohaib Ramzan.</p>
        <h2 className="mt-4 max-w-[18ch] text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          Want this for your business?
        </h2>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild className="min-h-12 px-5">
            <a href={hireUrl()}>
              Tell me about your process
              <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
          <Button asChild variant="outline" className="min-h-12 px-5">
            <a href={app.upworkUrl}>
              Hire on Upwork
              <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </div>
        <div className="mt-16 flex flex-wrap justify-between gap-4 border-t pt-6 text-xs leading-5 text-muted-foreground">
          <p>Demo with fictional data. Nothing you upload is stored.</p>
          <p>© {new Date().getFullYear()}Muhammad Sohaib Ramzan</p>
        </div>
      </Section>
    </footer>
  );
}
