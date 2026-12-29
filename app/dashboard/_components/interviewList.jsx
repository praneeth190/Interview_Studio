"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useState, useTransition } from "react";
import Analytics, { summarizeSessions } from "./Analytics";
import InterviewItemCard from "./interviewItemCard";

export default function InterviewList({ interviewList }) {
  const [query, setQuery] = useState("");
  const [retrying, startTransition] = useTransition();
  const router = useRouter();

  const sessions = interviewList ? summarizeSessions(interviewList.interviews, interviewList.scores) : [];
  const term = query.trim().toLowerCase();
  const visible = sessions.filter(item =>
    [item.jobPosition, item.mode, item.difficulty].join(" ").toLowerCase().includes(term)
  );
  return (
    <div>
      {interviewList && <Analytics sessions={sessions} scores={interviewList.scores} />}
      {interviewList === null && (
        <p role="alert">
          Couldn’t load your interviews.{" "}
          <button className="underline" disabled={retrying} onClick={() => startTransition(() => router.refresh())}>
            {retrying ? "Retrying..." : "Retry"}
          </button>
        </p>
      )}

      {interviewList && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold tracking-tight">Your interviews</h2>
          {(sessions.length > 3 || query) && (
            <label className="flex w-full items-center gap-2 rounded-xl border bg-background px-3 py-2 text-muted-foreground shadow-xs transition-shadow focus-within:ring-2 focus-within:ring-ring sm:w-72">
              <Search aria-hidden size={16} />
              <input type="search" value={query} onChange={event => setQuery(event.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none"
                aria-label="Search interviews by role, mode or difficulty" placeholder="Search role, mode or difficulty" />
            </label>
          )}
        </div>
      )}
      {sessions.some(item => item.count > 0) && (
        <p className="mt-1 mb-5 text-sm text-muted-foreground">
          Practicing again adds answers to the same report. Start a new interview for a separate score.
        </p>
      )}
      {interviewList?.interviews.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-background p-8 text-center text-muted-foreground">
          Create your first interview to start tracking progress.
        </p>
      )}
      {sessions.length > 0 && !visible.length && (
        <p role="status" className="rounded-2xl border bg-background p-6 text-sm text-muted-foreground">
          No matching interviews. <button className="font-semibold text-brand" onClick={() => setQuery("")}>Clear search</button>
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 my-3">
        {visible.map((interview) => (
            <InterviewItemCard
              interview={interview}
              key={interview.mockId}
            />
          ))}
      </div>
    </div>
  );
}
