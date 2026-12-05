import { cn } from "@/lib/utils";

export function scoreTone(score: number) {
  if (score >= 80) return "text-primary";
  if (score >= 60) return "text-foreground";
  return "text-warning";
}

export function ScoreBadge({ score, className }: { score: number; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-11 justify-center rounded-md border px-2 py-0.5 text-sm font-semibold tabular-nums", scoreTone(score), className)}>
      {score}
    </span>
  );
}
