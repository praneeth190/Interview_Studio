import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness } from "lucide-react";

export default function InterviewItemCard({ interview }) {
  const path = "/dashboard/interview/" + interview.mockId;
  return (
    <article className="flex flex-col rounded-2xl border bg-white p-5 shadow-xs transition hover:border-indigo-200">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <BriefcaseBusiness className="size-10 rounded-xl bg-indigo-50 p-2.5 text-indigo-700" />
        {interview.createdAt}
      </div>
      <h3 className="mt-4 text-lg font-semibold tracking-tight break-words">{interview.jobPosition}</h3>
      <p className="mt-1 mb-5 text-sm text-slate-600">
        {[interview.mode, interview.difficulty, interview.jobExperience + " yrs"].filter(Boolean).join(" · ")}
      </p>
      <div className="mt-auto flex justify-between border-t pt-4 text-sm font-semibold">
        <Link href={path + "/feedback"} className="text-slate-600 hover:underline">Feedback</Link>
        <Link href={path} className="flex items-center gap-1 text-indigo-700 hover:underline">Practice <ArrowUpRight size={16} /></Link>
      </div>
    </article>
  );
}
