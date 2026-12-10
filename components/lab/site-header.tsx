import type { ReactNode } from "react";
import { GitFork, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { app, hireUrl } from "@/lib/lab/config";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex min-h-20 max-w-[1200px] items-center justify-between gap-3 px-5 md:px-10">
        <a
          href="#"
          className="flex min-h-11 min-w-0 items-center gap-2.5 font-semibold tracking-tight"
          aria-label={`${app.name} home`}
        >
          {children ?? <span>{app.name}</span>}
        </a>
        <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-1 sm:gap-4">
          <a
            href="#how"
            className="hidden min-h-11 items-center text-sm text-muted-foreground hover:text-foreground sm:inline-flex"
          >
            How it works
          </a>
          <Button asChild variant="ghost" className="hidden size-11 sm:inline-flex" size="icon">
            <a href={app.repoUrl} aria-label="View source on GitHub">
              <GitFork aria-hidden="true" />
            </a>
          </Button>
          <Button asChild className="min-h-11 px-3 sm:px-4">
            <a href={hireUrl()}>
              Hire Sohaib
              <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        </nav>
      </div>
    </header>
  );
}
