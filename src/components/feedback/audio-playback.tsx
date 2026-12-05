"use client";

import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiFetch, ClientApiError } from "@/features/recording/upload";

/** Loads a short-lived signed URL for the stored recording on demand. */
export function AudioPlayback({ answerId }: { answerId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (url) {
    return (
      <audio controls autoPlay src={url} className="w-full" aria-label="내 녹음 재생">
        <track kind="captions" />
      </audio>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setError(null);
          try {
            const res = await apiFetch<{ url: string }>(`/api/answers/${answerId}/audio`);
            setUrl(res.url);
          } catch (e) {
            setError(e instanceof ClientApiError ? e.body.message : "재생할 수 없습니다.");
          } finally {
            setLoading(false);
          }
        }}
      >
        {loading ? <Loader2 className="animate-spin" /> : <Play />} 내 녹음 듣기
      </Button>
      {error && <span className="text-destructive text-sm">{error}</span>}
    </div>
  );
}
