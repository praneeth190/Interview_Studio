"use client";
import LoadingPanel, { Activity } from "@/components/ui/LoadingPanel";

import { use, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Maximize, Timer } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import QuestionsSection from "./_components/QuestionsSection";
import RecordAnswerSection from "./_components/RecordAnswerSection";
import { followUp, loadInterview } from "./questions";
import { canGenerate } from "./timing";

const Webcam = dynamic(() => import("react-webcam"), { ssr: false });
const duration = 600;

export default function StartInterview({ params }) {
  const { interviewId } = use(params);
  const { user } = useUser();
  if (!user) return <LoadingPanel title="Checking your session" />;
  const sessionKey = "interview:" + user.id + ":" + interviewId;
  return <Session key={sessionKey} id={interviewId} storageKey={sessionKey} />;
}

function Session({ id, storageKey }) {
  const router = useRouter();
  const [interview, setInterview] = useState(null);
  const [index, setIndex] = useState(0);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(null);
  const [finishingAnswer, setFinishingAnswer] = useState(false);
  const [deadline, setDeadline] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(duration);
  const [fullscreen, setFullscreen] = useState(false);
  const [camera, setCamera] = useState(true);
  const key = storageKey;
  const expired = remaining === 0;
  const generationClosed = !canGenerate(deadline);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    loadInterview(id).then(data => {
      if (!active) return;
      const previousEnd = Number(sessionStorage.getItem(key));
      const resume = previousEnd > Date.now() || Boolean(sessionStorage.getItem(key + ":draft"));
      const end = resume ? previousEnd : Date.now() + duration * 1000;
      setDeadline(end);
      sessionStorage.setItem(key, String(end));
      if (resume) {
        const position = Number(sessionStorage.getItem(key + ":index"));
        if (data.questions[position]) {
          setIndex(position);
          setSaved(sessionStorage.getItem(key + ":saved") === String(position));
        }
      } else {
        sessionStorage.removeItem(key + ":index");
        sessionStorage.removeItem(key + ":saved");
      }
      setInterview(data);
      const tick = () => {
        const left = Math.max(0, end - Date.now());
        setRemaining(Math.ceil(left / 1000));
        if (left > 0) timer = setTimeout(tick, left % 1000 || 1000);
      };
      tick();
    }).catch(() => setError("Could not load this interview. Refresh to retry."));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, key]);

  useEffect(() => {
    if (!interview) return;
    sessionStorage.setItem(key + ":index", String(index));
    if (saved) sessionStorage.setItem(key + ":saved", String(index));
  }, [saved, interview, key, index]);

  function finish() {
    sessionStorage.removeItem(key);
    sessionStorage.removeItem(key + ":draft");
    sessionStorage.removeItem(key + ":saved");
    sessionStorage.removeItem(key + ":index");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    router.replace("/dashboard/interview/" + id + "/feedback");
  }

  useEffect(() => {
    // Wait for the answer component to restore any draft before ending the session.
    if (!expired || busy === null || generating) return;
    if (busy && !saved) setFinishingAnswer(true);
    if (!busy && (saved || !finishingAnswer)) finish();
  }, [expired, busy, generating, saved, finishingAnswer]);

  if (!interview) return error
    ? <div role="alert" className="my-10 rounded-2xl border bg-background p-6">{error} <Button onClick={() => location.reload()}>Try again</Button></div>
    : <LoadingPanel title="Loading questions and session progress" />;
  const last = index === interview.questions.length - 1;

  async function advance(count) {
    if (!saved || generating || Date.now() >= deadline || (count && !canGenerate(deadline))) return;
    setError("");
    try {
      if (count) {
        setGenerating(true);
        const questions = await followUp(id, index, count, deadline);
        if (!questions || !canGenerate(deadline)) return;
        setInterview({ ...interview, questions });
      }
      setSaved(false);
      setIndex(index + 1);
    } catch {
      setError("Could not generate follow-ups. Retry or finish with your saved answers.");
    } finally {
      setGenerating(false);
    }
  }

  const finalMinute = remaining <= 60;
  const clock = [Math.floor(remaining / 60), remaining % 60]
    .map(value => String(value).padStart(2, "0")).join(":");

  return (
    <main className="max-w-5xl mx-auto py-6">
      <header className="mb-5 rounded-2xl border bg-background p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 break-words text-lg font-semibold tracking-tight">
            {interview.jobPosition}
            <span className="block text-sm text-muted-foreground font-normal tracking-normal">
              {[interview.mode, interview.difficulty].filter(Boolean).join(" · ")}
            </span>
          </h1>
          <div role="timer" aria-label="Time remaining"
            className={`flex items-center gap-2 rounded-full px-3 py-2 font-semibold tabular-nums sm:px-4 ${finalMinute
              ? "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-300"
              : "bg-tint text-brand"}`}>
            <Timer size={18} aria-hidden />
            {clock}
            <span className="hidden text-sm font-medium lg:inline">left</span>
          </div>
          <div className="flex w-full items-center gap-1.5 sm:w-auto">
            <ThemeToggle />
            {!fullscreen && <Button variant="ghost" size="icon" aria-label="Enter fullscreen" title="Enter fullscreen"
              onClick={() => document.documentElement.requestFullscreen?.().catch(() => setError("Fullscreen unavailable."))}>
              <Maximize aria-hidden />
            </Button>}
            <Button className="ml-auto sm:ml-0" variant="outline" disabled={busy || generating || (!saved && !index)} onClick={finish}>
              End interview
            </Button>
          </div>
        </div>
        <div role="progressbar" aria-label="Time remaining" aria-valuemin={0} aria-valuemax={duration}
          aria-valuenow={remaining} aria-valuetext={`${remaining} seconds remaining`}
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
          <div className={`h-full origin-left rounded-full motion-safe:transition-transform motion-safe:duration-500 ${finalMinute
            ? "bg-amber-500" : "bg-linear-to-r from-indigo-600 via-indigo-500 to-cyan-400"}`}
            style={{ transform: `scaleX(${remaining / duration})` }} />
        </div>
        {finalMinute && <p role="status" className="mt-3 text-sm font-medium text-amber-800 dark:text-amber-300">
          {expired ? "Time is up. Finish your answer and select Save answer to see feedback."
            : "Final minute. No more follow-ups. You can finish your answer after time runs out."}
        </p>}
      </header>
      <div className="grid md:grid-cols-2 gap-5">
        <QuestionsSection mockInterviewQuestion={interview.questions} activeQuestionIndex={index} />
        <div className="border bg-background rounded-2xl p-5">
          {camera && <Webcam mirrored audio={false} className="rounded-xl w-full" onUserMediaError={() => setCamera(false)} />}
          <Button variant="ghost" onClick={() => setCamera(!camera)}>{camera ? "Disable camera" : "Enable camera"}</Button>
          <RecordAnswerSection key={index} draftKey={key + ":draft"} mockInterviewQuestion={interview.questions}
            activeQuestionIndex={index} interviewData={interview} expired={expired}
            saved={saved} onBusy={setBusy} onSaved={() => setSaved(true)} />
        </div>
      </div>
      {error && <p role="alert">{error}</p>}
      <footer className="flex flex-wrap gap-3 justify-end items-center mt-5">
        {!saved && <p className="text-sm">Save your answer to continue.</p>}
        {saved && !last && <Button variant="outline" disabled={generating || generationClosed} onClick={() => advance(1)}>
          Ask a follow-up
        </Button>}
        <Button disabled={!saved || generating || expired || (last && generationClosed)} onClick={() => advance(last ? 3 : 0)}>
          {generating ? <Activity>Preparing follow-ups</Activity> : last ? "Continue with 3 follow-ups" : "Next question"}
        </Button>
      </footer>
    </main>
  );
}
