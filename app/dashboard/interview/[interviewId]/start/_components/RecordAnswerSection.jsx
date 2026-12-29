"use client";
import { Activity } from "@/components/ui/LoadingPanel";
import { Button } from '@/components/ui/button';
import { Mic } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import AudioVisualizer from '@/components/ui/AudioVisualizer';
import { useUser } from '@clerk/nextjs';

function RecordAnswerSection({ mockInterviewQuestion, activeQuestionIndex, interviewData, onSaved, expired, onBusy, saved, draftKey }) {
  const question = mockInterviewQuestion[activeQuestionIndex].question;
  const [draft] = useState(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(draftKey));
      if (value?.question === question && !saved) return value;
    } catch {
      // Keep editing available if browser storage is full.
    }
    return { text: "", submissionId: crypto.randomUUID() };
  });
  const [userAnswer, setUserAnswer] = useState(draft.text);
  const [pending, setPending] = useState(false);
  const [cached, setCached] = useState(Boolean(draft.text));
  const submission = useRef(draft);

  function edit(text, recorded = submission.current.recorded === true) {
    const current = submission.current;
    const submissionId = current.sent && current.text !== text ? crypto.randomUUID() : current.submissionId;
    submission.current = { question, text, submissionId, recorded: recorded && Boolean(text.trim()) };
    setUserAnswer(text);
    try {
      sessionStorage.setItem(draftKey, JSON.stringify(submission.current));
      setCached(true);
    } catch {
      setCached(false);
    }
  }
  const [isRecording, setIsRecording] = useState(false);
  const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(false);
  const { user } = useUser();

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const answerField = useRef(null);
  const focusTranscript = useRef(false);

  useEffect(() => {
    if (!loading && focusTranscript.current && answerField.current) {
      focusTranscript.current = false;
      answerField.current.focus();
      answerField.current.setSelectionRange(userAnswer.length, userAnswer.length);
    }
  }, [loading, userAnswer]);

  const [error, setError] = useState('');


  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        recorder.onstop = null;
        recorder.stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    onBusy(loading || isRecording || (!saved && Boolean(userAnswer.trim() || error)));
  }, [loading, isRecording, saved, userAnswer, error, onBusy]);

  const startRecording = async () => {
    setStage("Connecting microphone");
    setError('');
    setLoading(true);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      window.speechSynthesis?.cancel();
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recorder.ondataavailable = event => audioChunksRef.current.push(event.data);
      recorder.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        setIsRecording(false);
        handleStop(recorder.mimeType);
      };
      recorder.start();
      setIsRecording(true);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      setError('Microphone unavailable. Allow microphone access or type your answer.');
    } finally {
      setLoading(false);
    }
  };

  const stopRecording = () => {
    setStage("Processing audio");
    setLoading(true);
    mediaRecorderRef.current.stop();
  };

  const handleStop = async (type) => {
    setStage("Transcribing your answer");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', new Blob(audioChunksRef.current, { type }));
      const response = await fetch('/api/transcribe', { method: 'POST', body: formData });
      const data = await response.json();
      if (!response.ok || !data.text?.trim()) {
        throw new Error('Empty transcript');
      }
      if (!mounted.current) return;
      const previous = submission.current.text.trimEnd();
      focusTranscript.current = true;
      edit([previous, data.text.trim()].filter(Boolean).join(" "), true);
    } catch {
      setError('Could not transcribe the recording. Record again or type your answer.');
    } finally {
      audioChunksRef.current = [];
      setLoading(false);
    }
  };

  const saveAnswer = async (answer) => {
    setStage("Saving and reviewing your answer");
    setLoading(true);
    setError('');
    try {
      submission.current.sent = true;
      try {
        sessionStorage.setItem(draftKey, JSON.stringify(submission.current));
      } catch {
        setCached(false);
      }
      const response = await fetch('/api/save-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mockIdRef: interviewData.mockId,
          question,
          userAns: answer,
          recorded: submission.current.recorded === true,
          submissionId: submission.current.submissionId,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("Save failed");
      sessionStorage.removeItem(draftKey);
      setPending(result.pending ? result.reason || "unavailable" : false);
      onSaved();
    } catch {
      setError("Save unconfirmed. Check your connection and retry with the same answer.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='flex items-center justify-center flex-col'>
      {isRecording && <AudioVisualizer stream={mediaRecorderRef.current.stream} isRecording />}
      <Button
        disabled={loading || saved || !question || !user || (expired && !isRecording)}
        variant='outline'
        className='my-4 w-full'
        onClick={isRecording ? stopRecording : startRecording}
      >
        {isRecording ?
          <span className='text-red-600 dark:text-red-300 flex gap-2'>
            <Mic /> Stop Recording
          </span>
          :
          loading ? <Activity>{stage}</Activity> : expired ? "Time is up" : userAnswer.trim() ? "Record more" : "Record answer"}
      </Button>

      {(!saved || userAnswer) && <>
      <label className="self-start text-sm font-semibold" htmlFor="answer">Your answer</label>
      <textarea
        ref={answerField}
        id="answer"
        rows={5}
        className="w-full border rounded-xl p-3 my-3 text-sm leading-relaxed focus:outline-ring"
        placeholder="Type your answer or record it above"
        value={userAnswer}
        disabled={loading || isRecording || saved}
        onChange={event => edit(event.target.value)}
      />
      </>}
      {!saved && userAnswer && (
        <p role="status" className="text-sm text-muted-foreground">
          {submission.current.recorded && "Review the transcript or add more before saving. "}
          {cached ? "Draft saved in this tab." : "Draft in memory only."}
        </p>
      )}
      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
      {saved ? (
        <p role="status">{pending ? (pending === "limit" ? "Answer saved. AI usage limit reached. Request a review later from Feedback." : "Answer saved. Request a review from Feedback when the service is available.") : "Answer and feedback saved."}</p>
      ) : (
        <Button
          disabled={loading || isRecording || !userAnswer.trim() || !question || !user}
          className="mt-3 w-full"
          onClick={() => saveAnswer(userAnswer)}
        >
          Save answer
        </Button>
      )}
    </div>
  );
}

export default RecordAnswerSection;
