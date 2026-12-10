import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Section({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "mx-auto w-full max-w-[1200px] min-w-0 px-5 py-16 md:px-10 md:py-[100px]",
        className,
      )}
      {...props}
    />
  );
}
