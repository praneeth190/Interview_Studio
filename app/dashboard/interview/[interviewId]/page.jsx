"use client";
import LoadingPanel from "@/components/ui/LoadingPanel";
import { loadInterview } from "./start/questions";

import React, { useEffect, use, useState } from 'react';
import Webcam from 'react-webcam';
import { CameraIcon } from 'lucide-react';
import { useRouter } from "next/navigation";
import ResumeMatch from "@/app/dashboard/_components/ResumeMatch";
import AudioVisualizer from "@/components/ui/AudioVisualizer";

function Interview({ params }) {
    const [interviewData, setInterviewData] = useState(null);
    const [stream, setStream] = useState(null);
    const [webCamEnable, setWebCamEnable] = useState(false);
    const [camError, setCamError] = useState(false);
    const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(true);

    const resolvedParams = use(params);
    const interviewId = resolvedParams.interviewId;
    const router = useRouter();

    useEffect(() => {
        if (interviewId) GetInterviewDetails();
    }, [interviewId]);

    const GetInterviewDetails = async () => {
        try {
            setInterviewData(await loadInterview(interviewId));
        } catch (error) {
            console.error("DB Error:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleStartInterview = async () => {
        const elem = document.documentElement;
        try {
            if (elem.requestFullscreen) await elem.requestFullscreen();
            else if (elem.webkitRequestFullscreen) await elem.webkitRequestFullscreen();
            else if (elem.msRequestFullscreen) await elem.msRequestFullscreen();
        } catch (err) {
            console.log("Fullscreen failed:", err);
        }
        setTimeout(() => {
            router.push(`/dashboard/interview/${interviewId}/start`);
        }, 200);
    };

    if (loading) return <LoadingPanel title="Preparing your interview overview" />;

    if (!interviewData) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <p className="text-sm text-muted-foreground">Interview not found.</p>
            </div>
        );
    }

    return (
        <div className="py-5">

            <div className="mb-5">
                <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                    Interview prep
                </p>
                <h1>{interviewData.jobPosition}</h1>
                <p className="mt-2 text-muted-foreground">{[interviewData.mode, interviewData.difficulty, "10 minutes"].filter(Boolean).join(" · ")}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">

                {/* Job details card */}
                <div className="bg-background border rounded-xl p-5 flex flex-col gap-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Job details
                    </p>

                    <div className="flex flex-col gap-3">
                        <div>
                            <p className="text-xs text-muted-foreground mb-0.5">Position</p>
                            <p className="text-sm font-medium">{interviewData.jobPosition}</p>
                        </div>
                        <div className="border-t border-border pt-3">
                            <p className="text-xs text-muted-foreground mb-0.5">Description</p>
                            <p className="text-sm">{interviewData.jobDesc}</p>
                        </div>
                        <div className="border-t border-border pt-3">
                            <p className="text-xs text-muted-foreground mb-0.5">Experience</p>
                            <p className="text-sm">{interviewData.jobExperience} {Number(interviewData.jobExperience) === 1 ? 'year' : 'years'}</p>
                        </div>
                    </div>

                    <div className="border-t border-border pt-4">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Test your camera and microphone here. The 10-minute interview opens in fullscreen. You can record or type answers.
                        </p>
                    </div>
                </div>

                {/* Webcam panel */}
                <div className="order-first flex min-w-0 flex-col gap-3 md:order-none">
                    <div className="flex h-[clamp(10rem,34svh,17rem)] flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border bg-muted">
                        {webCamEnable && !camError ? (
                            <Webcam
                                audio muted
                                onUserMedia={setStream}
                                onUserMediaError={() => { setWebCamEnable(false); setCamError(true); }}
                                mirrored={true}
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <>
                                <CameraIcon className="w-10 h-10 text-muted-foreground opacity-40" />
                                <p className="text-xs text-muted-foreground">
                                    {camError ? 'Camera access denied' : 'Camera disabled'}
                                </p>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => { setStream(null); setCamError(false); setWebCamEnable(!webCamEnable); }}
                            className="min-h-10 flex-auto rounded-lg border px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted"
                        >
                            {webCamEnable ? 'Disable webcam & microphone' : 'Enable webcam & microphone'}
                        </button>
                        <button
                            onClick={handleStartInterview}
                            className="min-h-10 flex-auto rounded-lg bg-foreground px-5 py-2 text-sm font-medium text-background transition-opacity hover:opacity-90"
                        >
                            Start interview
                        </button>
                    </div>

                    {webCamEnable && stream && <AudioVisualizer stream={stream} isRecording />}
                    {camError && (
                        <p className="text-xs text-red-600 dark:text-red-400 text-center">
                            Could not access camera. Check browser permissions and try again.
                        </p>
                    )}
                </div>
            </div>

            {interviewData.match && (
                <div className="mt-5">
                    <ResumeMatch match={interviewData.match} />
                </div>
            )}
        </div>
    );
}

export default Interview;
