import Link from "next/link";
import { ArrowUpRight, Cpu, MessagesSquare, Contact, Layers, BriefcaseBusiness, RotateCcw, Play } from "lucide-react";

const icons = { Technical: Cpu, Behavioral: MessagesSquare, "HR screening": Contact, Mixed: Layers };

export default function InterviewItemCard({ interview }) {
  const path = "/dashboard/interview/" + interview.mockId;
  const Icon = icons[interview.mode] ?? BriefcaseBusiness;
  const practiced = interview.count > 0;
  return (
    <article className="session-card flex min-w-0 flex-col rounded-2xl border bg-background p-5 shadow-xs hover:border-tint-border hover:shadow-md">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <Icon aria-hidden className="size-10 rounded-xl bg-tint p-2.5 text-brand" />
        {interview.createdAt}
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-tight break-words">{interview.jobPosition}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {[interview.mode, interview.difficulty, interview.jobExperience + " yrs"].filter(Boolean).join(" · ")}
      </p>
      <p className="my-4 text-sm">
        {practiced ? (
          <>
            <strong>{interview.rating !== null ? interview.rating + "/10" : "Unscored"}</strong>
            <span className="text-muted-foreground"> · {interview.count} {interview.count === 1 ? "answer" : "answers"}</span>
            {interview.pending > 0 && <span className="text-muted-foreground"> · {interview.pending} awaiting review</span>}
          </>
        ) : "Ready to start"}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm font-semibold">
        {practiced && <Link href={path + "/feedback"} className="inline-flex items-center gap-1 hover:text-brand">Feedback <ArrowUpRight size={15} /></Link>}
        <Link href={path} className="inline-flex items-center gap-2 rounded-xl bg-tint px-3 py-2 text-brand transition-colors hover:bg-indigo-600 hover:text-white">
          {practiced ? <><RotateCcw size={14} /> Practice again</> : <><Play size={14} /> Start interview</>}
        </Link>
      </div>
    </article>
  );
}
