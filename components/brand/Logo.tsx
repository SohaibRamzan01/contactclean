export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-semibold tracking-[-0.04em]">
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" className="fill-brand" />
        <path
          d="M10 9h12M10 15h5M10 21h4m3-2 3 3 6-8"
          className="stroke-brand-foreground"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>
        Contact<span className="font-normal">Clean</span>
      </span>
    </span>
  );
}
