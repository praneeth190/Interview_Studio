"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, ChevronDown, BookOpen, CheckCircle2, Target, Lightbulb, Clock3 } from "lucide-react";
import { getFeedback } from "@/app/dashboard/getInterviews";
import ResumeMatch from "@/app/dashboard/_components/ResumeMatch";
import { downloadReport } from "@/utils/report";
import { Button } from "@/components/ui/button";
import LoadingPanel, { Activity } from "@/components/ui/LoadingPanel";

function score(value) {
  if (value == null || value === "") return null;
  const n = Number(String(value).split("/")[0]);
  return Number.isFinite(n) && n >= 0 && n <= 10 ? n : null;
}

function metrics(answer) {
  return {
    Communication: score(answer.communicationScore),
    "Confidence in wording": score(answer.confidenceScore),
    Accuracy: score(answer.details?.accuracy),
    Relevance: score(answer.details?.relevance),
    Completeness: score(answer.details?.completeness),
  };
}

function Breakdown({ values }) {
  return (
    <dl className="grid gap-4">
      {Object.entries(values).map(([label, value]) => value != null && (
        <div key={label}>
          <div className="mb-1.5 flex justify-between gap-2 text-sm">
            <dt>{label}</dt><dd className="font-semibold tabular-nums">{value}/10</dd>
          </div>
          <div className="h-1.5 rounded-full bg-muted">
            <div className="score-fill h-full rounded-full bg-indigo-500" style={{width: value * 10 + "%"}} />
          </div>
        </div>
      ))}
    </dl>
  );
}

function AnswerReview({ item, summary, onRetry, reviewing, error }) {
  const details = item.details ?? {};
  const rating = score(item.rating);
  const badge = rating == null ? "bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300" :
    rating >= 7 ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300" : "bg-tint text-brand";
  return (
    <details className="group rounded-2xl border bg-background shadow-xs open:border-tint-border">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-4 focus-visible:outline-indigo-500 sm:gap-5 sm:p-5">
        <span className="rounded-lg bg-muted px-2.5 py-2 text-xs font-semibold text-muted-foreground">{summary}</span>
        <span className="min-w-0 flex-1 break-words text-sm font-medium leading-relaxed sm:text-base">{item.question}</span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${badge}`}>
          {rating == null ? "Unscored" : rating + "/10"}
        </span>
        <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-6 border-t p-5 sm:p-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-5 text-sm leading-6 break-words">
          <div className="rounded-xl bg-muted p-4">
            <h3 className="mb-1 font-semibold">Your answer</h3>
            <p className="whitespace-pre-wrap text-foreground">{item.userAns || "No transcript available"}</p>
          </div>
          {item.feedback && <div><h3 className="mb-1 font-semibold">Feedback</h3><p>{item.feedback}</p></div>}
          {[
            ["What worked", details.strengths, CheckCircle2],
            ["What to improve", details.gaps, Target],
            ["Example answer", details.improvedAnswer, BookOpen],
            ["Next exercise", details.practice, Lightbulb],
          ].map(([title, body, Icon]) => body && (
            <div key={title}>
              <h3 className="mb-1 flex items-center gap-2 font-semibold"><Icon className="size-4 text-brand" />{title}</h3>
              <p className="whitespace-pre-wrap text-foreground">{body}</p>
            </div>
          ))}
        </div>
        <aside className="rounded-xl border p-5 self-start">
          {rating != null ? (
            <><h3 className="mb-4 font-semibold">Score breakdown</h3><Breakdown values={{Overall: rating, ...metrics(item)}} /></>
          ) : (
            <div className="space-y-3 text-sm">
              <Clock3 className="size-5 text-amber-600 dark:text-amber-400" />
              <h3 className="font-semibold">Answer saved</h3>
              <p className="text-muted-foreground">This answer has no score yet. It’s excluded from your average.</p>
              {item.submissionId && <Button disabled={reviewing != null} onClick={() => onRetry(item)}>
                {reviewing === item.id ? <Activity>Reviewing answer</Activity> : "Get feedback"}
              </Button>}
              {error && <p role="alert" className="text-amber-900 dark:text-amber-300">{error}</p>}
            </div>
          )}
        </aside>
      </div>
    </details>
  );
}

export default function Feedback({ params }) {
  const { interviewId } = use(params);
  return <Report key={interviewId} id={interviewId} />;
}

function Report({ id }) {
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [reviewing, setReviewing] = useState(null);
  const [errors, setErrors] = useState({});
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    let active = true;
    getFeedback(id).then(data => {
      if (active) setReport(data);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [id, attempt]);

  async function retry(item) {
    setReviewing(item.id);
    setErrors(previous => ({ ...previous, [item.id]: "" }));
    try {
      const response = await fetch("/api/save-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mockIdRef: id, submissionId: item.submissionId, retry: true }),
      });
      const data = await response.json();
      if (response.status === 401) throw new Error("Sign in again to request feedback.");
      if (data.reason === "limit") {
        const when = data.retryAt ? " Try again after " + new Date(data.retryAt).toLocaleString() + "." : " Try again later.";
        throw new Error("AI usage limit reached." + when);
      }
      if (!response.ok || !data.success || data.pending) throw new Error("The review service is unavailable. Please try later.");
      setReport(await getFeedback(id));
    } catch (error) {
      const message = error.name === "Error" ? error.message : "Check your connection and try again.";
      setErrors(previous => ({ ...previous, [item.id]: message }));
    } finally {
      setReviewing(null);
    }
  }

  if (failed) return (
    <section role="alert" className="my-10 rounded-2xl border bg-background p-8">
      <h1 className="mb-4 text-xl">Couldn’t load this report</h1>
      <Button onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Reload report</Button>
    </section>
  );
  if (!report) return <LoadingPanel title="Loading your interview report" />;
  const { answers, summary } = report;
  const scored = answers.filter(item => score(item.rating) != null);
  const average = scored.length ? (scored.reduce((sum, item) => sum + score(item.rating), 0) / scored.length).toFixed(1) : null;
  const averages = {};
  for (const key of Object.keys(metrics({}))) {
    const values = scored.map(item => metrics(item)[key]).filter(value => value != null);
    if (values.length) averages[key] = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1);
  }
  const label = average == null ? "Awaiting review" : average >= 8.5 ? "Excellent" :
    average >= 7 ? "Good" : average >= 5 ? "Average" : "Needs work";

  async function download() {
    setExporting(true);
    setExportError("");
    try {
      await downloadReport(summary, answers, average ?? "Pending", id);
    } catch {
      setExportError("Unable to download. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl py-8">
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-brand">
        <ArrowLeft size={16} /> Dashboard
      </Link>
      <header className="my-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1>Interview feedback</h1>
          <p className="mt-2 text-sm text-muted-foreground">{[summary.jobPosition, summary.mode, summary.difficulty, summary.createdAt].filter(Boolean).join(" · ")}</p>
        </div>
        {answers.length > 0 && <Button disabled={exporting || reviewing != null} onClick={download}>
          {exporting ? <Activity>Preparing PDF</Activity> : <><Download /> Download PDF</>}
        </Button>}
      </header>
      {exportError && <p role="alert">{exportError}</p>}
      {!answers.length ? (
        <section className="rounded-2xl border bg-background p-8 text-center">
          <h2 className="text-xl font-semibold">No saved answers yet</h2>
          <p className="my-4 text-muted-foreground">Record or type an answer during your interview to get a review.</p>
          <Button asChild><Link href={`/dashboard/interview/${id}/start`}>Start interview</Link></Button>
        </section>
      ) : (
        <>
          <section className="mb-6 grid overflow-hidden rounded-3xl border bg-background shadow-xs md:grid-cols-[2fr_3fr]">
            <div className="flex flex-col justify-center bg-linear-to-br from-slate-950 to-indigo-900 p-7 text-white sm:p-9">
              <h2 className="text-sm font-medium text-indigo-100">Overall rating</h2>
              <div className="my-4 text-5xl font-semibold tracking-tight tabular-nums">
                {average ?? "—"}<span className="text-xl text-indigo-200"> / 10</span>
              </div>
              <p className="font-medium">{label}</p>
              <p className="mt-2 text-sm text-indigo-100">{scored.length} of {answers.length} answers scored</p>
            </div>
            <div className="p-7">
              <h2 className="mb-5 text-lg font-semibold">Skill averages</h2>
              {Object.keys(averages).length ? <Breakdown values={averages} /> : <p className="text-sm text-muted-foreground">No individual skill scores are available for this session.</p>}
            </div>
          </section>
          <ResumeMatch match={summary.match} />
          <h2 className="mb-4 mt-8 text-xl font-semibold tracking-tight">Question review</h2>
          <div className="space-y-3">
            {answers.map((item, i) => (
              <AnswerReview key={item.id} item={item} summary={"Q" + (i + 1)}
                onRetry={retry} reviewing={reviewing} error={errors[item.id]} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
