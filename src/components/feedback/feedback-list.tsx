import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { QUESTION_TYPE_META, type QuestionType } from "@/features/questions/data";
import type { FeedbackListItem } from "@/features/data/records";
import { formatDateTime } from "@/lib/utils";
import { ScoreBadge } from "./score-badge";

export function FeedbackList({ items }: { items: FeedbackListItem[] }) {
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={item.answerId}>
          <Link href={`/feedback/${item.answerId}`} className="hover:bg-muted flex items-center gap-3 px-1 py-3 transition-colors sm:px-2">
            <ScoreBadge score={item.total} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{item.questionText}</p>
              <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-1.5 text-xs">
                <span>{formatDateTime(item.createdAt)}</span>
                <Badge variant="secondary">{QUESTION_TYPE_META[item.questionType as QuestionType]?.label ?? item.questionType}</Badge>
                {item.mode === "mock" && <Badge variant="outline">모의고사</Badge>}
                {item.isRetry && <Badge variant="accent">재훈련</Badge>}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
