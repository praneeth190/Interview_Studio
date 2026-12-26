"use client";
import LoadingPanel from "@/components/ui/LoadingPanel"

import { getInterviews } from "../getInterviews";
import { useUser } from "@clerk/nextjs";
import React, { useEffect, useState } from "react";
import Analytics from "./Analytics";
import InterviewItemCard from "./interviewItemCard";

function InterviewList() {
  const { user } = useUser();
  const [interviewList, setInterviewList] = useState(undefined);
  const [attempt, setAttempt] = useState(0);
  const userId = user?.id;

  useEffect(() => {
    let active = true;
    setInterviewList(undefined);
    if (userId) {
      getInterviews().catch(() => null).then((result) => {
        if (active) setInterviewList(result);
      });
    }
    return () => { active = false; };
  }, [userId, attempt]);

  return (
    <div>
      {interviewList === undefined && <LoadingPanel compact title="Loading performance and sessions" />}
      {interviewList && <Analytics {...interviewList} />}
      {interviewList === null && (
        <p role="alert">
          Couldn’t load your interviews.{" "}
          <button className="underline" onClick={() => setAttempt(value => value + 1)}>
            Retry
          </button>
        </p>
      )}

      <h2 className="text-xl font-semibold text-zinc-900">Previous sessions</h2>
      {interviewList?.interviews.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-white p-8 text-center text-slate-600">
          Create your first interview to start tracking progress.
        </p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 my-3">
        {interviewList &&
          interviewList.interviews.map((interview) => (
            <InterviewItemCard
              interview={interview}
              key={interview.mockId}
            />
          ))}
      </div>
    </div>
  );
}

export default InterviewList;
