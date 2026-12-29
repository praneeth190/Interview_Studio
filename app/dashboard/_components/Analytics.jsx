import Link from "next/link";
import { ArrowUpRight, AudioLines, ChartNoAxesCombined, Speech, Star } from "lucide-react";

function average(rows, field) {
  const values = rows.filter(row => row[field] != null && row[field] !== "")
    .map(row => Number(String(row[field]).split("/")[0]))
    .filter(n => Number.isFinite(n) && n >= 0 && n <= 10);
  if (!values.length) return null;
  return (values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(1);
}

export function summarizeSessions(interviews, scores) {
  const groups = new Map();
  for (const score of scores) {
    if (!groups.has(score.mockId)) groups.set(score.mockId, []);
    groups.get(score.mockId).push(score);
  }
  return interviews.map(item => {
    const answers = groups.get(item.mockId) ?? [];
    return { ...item, count: answers.length, rating: average(answers, "rating"),
      pending: answers.filter(answer => answer.rating == null).length };
  });
}

export default function Analytics({ sessions, scores }) {
  const recent = sessions.filter(item => item.rating !== null).slice(0, 5);
  const practiced = sessions.filter(item => item.count > 0).length;
  const metrics = [
    ["Overall rating", "rating", Star, "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300", "bg-amber-500"],
    ["Communication", "communication", Speech, "bg-tint text-brand", "bg-indigo-500"],
    ["Confidence in wording", "confidence", AudioLines, "bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-300", "bg-teal-500"],
  ];

  return (
    <section aria-label="Performance" className="mb-9 grid gap-5 lg:grid-cols-[1fr_1.15fr]">
      <div className="rounded-3xl border bg-background p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-semibold tracking-tight">Your performance</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {practiced} {practiced === 1 ? "interview" : "interviews"} practiced · {scores.length} {scores.length === 1 ? "answer" : "answers"} saved
        </p>
        <dl className="mt-5 space-y-4">
          {metrics.map(([label, field, Icon, color, fill]) => {
            const value = average(scores, field);
            if (field === "communication" && value === null) return null;
            return (
              <div key={field} className="grid grid-cols-[1fr_auto] items-center gap-x-3">
                <dt className="flex items-center gap-3 text-sm font-medium">
                  <Icon aria-hidden className={`size-9 shrink-0 rounded-xl p-2 ${color}`} />{label}
                </dt>
                <dd className="font-semibold tabular-nums">{value ?? "—"} <span className="text-xs font-normal text-muted-foreground">/ 10</span></dd>
                <div aria-hidden className="col-span-2 ml-12 -mt-0.5 h-1.5 rounded-full bg-muted">
                  <div className={`score-fill h-full rounded-full ${fill}`} style={{width: Number(value) * 10 + "%"}} />
                </div>
              </div>
            );
          })}
        </dl>
      </div>
      <div className="flex flex-col rounded-3xl border bg-background p-5 shadow-xs sm:p-6">
        <h2 className="text-lg font-semibold tracking-tight">Recent scores</h2>
        {recent.length ? (
          <div className="mt-2 divide-y">
            {recent.map(item => (
              <Link key={item.mockId} href={`/dashboard/interview/${item.mockId}/feedback`}
                className="group -mx-2 grid grid-cols-[minmax(0,1.2fr)_1fr_auto] items-center gap-3 rounded-xl px-2 py-3 text-sm transition-colors hover:bg-tint/60 hover:text-brand">
                <div className="min-w-0">
                  <p className="truncate font-medium">{item.jobPosition}</p>
                  <p className="text-xs text-muted-foreground">{item.createdAt}</p>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div className="score-fill h-full rounded-full bg-linear-to-r from-indigo-600 to-violet-400" style={{width: item.rating * 10 + "%"}} />
                </div>
                <span className="flex items-center gap-2 font-semibold tabular-nums">{item.rating}
                  <ArrowUpRight size={15} className="text-muted-foreground transition-transform motion-safe:group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="my-auto px-4 py-6 text-center text-sm text-muted-foreground">
            <ChartNoAxesCombined className="mx-auto mb-3 size-12 rounded-2xl bg-tint p-3 text-brand" />
            Your first scored answer will appear here.
          </div>
        )}
      </div>
    </section>
  );
}
