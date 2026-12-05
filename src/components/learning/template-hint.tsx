import Link from "next/link";
import { LayoutTemplate } from "lucide-react";
import { templatesForType } from "@/features/learning/catalog";
import type { QuestionType } from "@/features/questions/data";

/** Practice ↔ Learning link: the answer template for this question type, folded by default. */
export function TemplateHint({ type }: { type: QuestionType }) {
  const templates = templatesForType(type);
  if (templates.length === 0) return null;
  return (
    <div className="mb-4 space-y-2">
      {templates.map((t) => (
        <details key={t.id} className="bg-card group rounded-lg border">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium">
            <LayoutTemplate className="text-primary size-4" />
            템플릿 보며 답하기: {t.title}
            <span className="text-muted-foreground ml-auto text-xs group-open:hidden">펼치기</span>
            <span className="text-muted-foreground ml-auto hidden text-xs group-open:inline">접기</span>
          </summary>
          <div className="space-y-3 border-t px-4 py-3">
            {t.concept.order && (
              <ol className="flex flex-wrap gap-1.5 text-xs">
                {t.concept.order.map((o) => (
                  <li key={o.step} className="bg-muted rounded px-2 py-1">
                    {o.step}
                  </li>
                ))}
              </ol>
            )}
            <ul className="space-y-1.5">
              {t.examples.map((s) => (
                <li key={s.en}>
                  <span className="block text-sm" lang="en">
                    {s.en}
                  </span>
                  <span className="text-muted-foreground block text-xs">{s.ko}</span>
                </li>
              ))}
            </ul>
            <Link href={`/learning/${t.id}`} className="text-primary text-sm hover:underline">
              이 템플릿 자세히 배우기
            </Link>
          </div>
        </details>
      ))}
    </div>
  );
}
