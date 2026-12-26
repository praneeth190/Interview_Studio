"use client";
import LoadingPanel, { Activity } from "@/components/ui/LoadingPanel";

import { use, useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import QuestionsSection from "./_components/QuestionsSection";
import RecordAnswerSection from "./_components/RecordAnswerSection";
import { followUp, loadInterview } from "./questions";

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
  const [busy, setBusy] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [remaining, setRemaining] = useState(duration);
  const [fullscreen, setFullscreen] = useState(false);
  const [camera, setCamera] = useState(true);
  const key = storageKey;
  const expired = remaining === 0;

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
      const deadline = Number(sessionStorage.getItem(key));
      const resume = deadline > Date.now() || Boolean(sessionStorage.getItem(key + ":draft"));
      const end = resume ? deadline : Date.now() + duration * 1000;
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
      const tick = () => setRemaining(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
      tick();
      timer = setInterval(tick, 1000);
    }).catch(() => setError("Could not load this interview. Refresh to retry."));
    return () => {
      active = false;
      clearInterval(timer);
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
    if (expired && !busy && !generating && (saved || index > 0)) finish();
  }, [expired, busy, generating, saved, index]);

  if (!interview) return error
    ? <div role="alert" className="my-10 rounded-2xl border bg-white p-6">{error} <Button onClick={() => location.reload()}>Try again</Button></div>
    : <LoadingPanel title="Loading questions and session progress" />;
  const last = index === interview.questions.length - 1;

  async function advance(count) {
    setError("");
    try {
      if (count) {
        setGenerating(true);
        const questions = await followUp(id, index, count);
        setInterview({ ...interview, questions });
        if (Date.now() >= Number(sessionStorage.getItem(key))) return;
      }
      setSaved(false);
      setIndex(index + 1);
    } catch {
      setError("Could not generate follow-ups. Retry or finish with your saved answers.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto py-6">
      <header className="flex flex-wrap items-center gap-4 mb-5">
        <h1 className="text-xl font-semibold mr-auto">{interview.jobPosition}<span className="block text-sm text-slate-500 font-normal">{[interview.mode, interview.difficulty].filter(Boolean).join(" ? ")}</span></h1>
        <span className={remaining <= 60 ? "text-red-700 font-mono" : "font-mono"}>
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
        </span>
        {!fullscreen && <Button variant="ghost" onClick={() => document.documentElement.requestFullscreen?.().catch(() => setError("Fullscreen unavailable."))}>
          Fullscreen
        </Button>}
        <Button variant="outline" disabled={busy || generating || (!saved && !index)} onClick={finish}>
          End interview
        </Button>
      </header>
      {remaining <= 60 && <p role="status" className="text-red-700 mb-4">
        {expired ? "Time is up. Finish saving your answer to see feedback." : "Under a minute left. Wrap up your answer."}
      </p>}
      <progress className="w-full mb-4 accent-indigo-600" aria-label="Time elapsed" max={duration} value={duration - remaining} />
      <div className="grid md:grid-cols-2 gap-5">
        <QuestionsSection mockInterviewQuestion={interview.questions} activeQuestionIndex={index} />
        <div className="border bg-white rounded-2xl p-5">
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
        {saved && !last && <Button variant="outline" disabled={generating || expired} onClick={() => advance(1)}>
          Ask a follow-up
        </Button>}
        <Button disabled={!saved || generating || expired} onClick={() => advance(last ? 3 : 0)}>
          {generating ? <Activity>Preparing follow-ups</Activity> : last ? "Continue with 3 follow-ups" : "Next question"}
        </Button>
      </footer>
    </main>
  );
}
