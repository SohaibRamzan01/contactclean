export type StepStatus = "idle" | "running" | "done" | "error" | "skipped";

export type Step = {
  id: string;
  label: string;
  detail?: string;
  status: StepStatus;
  ms?: number;
};

export type RunResult<T> = {
  recorded?: "placeholder";
  mode: "sample" | "live";
  model: string;
  steps: {
    id: string;
    label: string;
    ms: number;
  }[];
  output: T;
  totalMs: number;
};

export type ApiError = {
  error: {
    code: "NO_KEY" | "RATE_LIMIT" | "TOO_LARGE" | "BAD_INPUT" | "AI_FAILED";
    message: string;
    retryAfter?: number;
  };
};
