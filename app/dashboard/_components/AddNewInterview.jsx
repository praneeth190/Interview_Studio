"use client";
import { Activity } from "@/components/ui/LoadingPanel";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UploadCloud, Plus, FileCheck2, ArrowRight, ChevronDown, AudioLines } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { modes, difficulties } from "@/utils/interviewOptions";
import { createInterview } from "../getInterviews";

const field = "block w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base font-normal leading-5 text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-500 focus:ring-3 focus:ring-indigo-100 sm:text-sm";
const label = "flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-slate-800";

function Choice({ title, value, options, onChange }) {
  return (
    <label className={label}>
      {title}
      <span className="relative block">
        <select className={field + " cursor-pointer appearance-none pr-10"} value={value}
          onChange={event => onChange(event.target.value)}>
          {Object.keys(options).map(name => <option key={name}>{name}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-500" />
      </span>
      <span className="text-xs font-normal leading-5 text-slate-500">{options[value]}</span>
    </label>
  );
}

export default function AddNewInterview() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function choose(pdf) {
    if (!pdf) return;
    const valid = /\.pdf$/i.test(pdf.name);
    setFile(valid ? pdf : null);
    setError(valid ? "" : "Choose a PDF file.");
  }

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    let message = "Unable to read this résumé. Try a text-based PDF.";
    try {
      let resumeText = "";
      if (file) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/parse-resume", { method: "POST", body: form });
        const result = await res.json();
        if (!res.ok || !result.text?.trim()) throw new Error();
        resumeText = result.text.trim();
        if (resumeText.length > 80000) {
          setError("Choose a shorter résumé (up to 80,000 characters).");
          return;
        }
      }
      message = "Could not generate your interview. Check your connection and try again.";
      const id = await createInterview({ ...fields, mode, difficulty, resumeText });
      setOpen(false);
      router.push("/dashboard/interview/" + id);
    } catch {
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <Button className="h-11 bg-indigo-600 px-5 text-white shadow-sm hover:bg-indigo-700"
        onClick={() => { setFile(null); setError(""); setDragging(false); setOpen(true); }}>
        <Plus /> New interview
      </Button>
      <DialogContent showCloseButton={!busy}
        className="flex max-h-[92dvh] w-[calc(100%-2rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-3xl border-0 p-0 shadow-2xl">
        <DialogHeader className="shrink-0 border-b border-slate-100 px-5 py-5 text-left sm:px-7">
          <div className="flex items-center gap-3 pr-5">
            <AudioLines aria-hidden className="size-11 shrink-0 rounded-2xl bg-indigo-50 p-2.5 text-indigo-600" />
            <div>
              <DialogTitle className="text-xl font-semibold tracking-tight text-slate-950">New interview</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-slate-500">5 tailored questions · 10 minutes</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-7">
            <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <label className={label}>
                  Target role
                  <input className={field} name="jobPosition" placeholder="e.g. Backend engineer" required maxLength={120} />
                </label>
                <label className={label}>
                  Years of experience
                  <input className={field} type="number" name="jobExperience" min="0" max="80" step="0.5" placeholder="e.g. 2" required />
                </label>
              </div>
              <label className={label}>
                Job description
                <textarea className={field + " min-h-20 resize-y"} rows={3} name="jobDesc" maxLength={18000}
                  required placeholder="Paste the job requirements, skills and responsibilities" />
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Choice title="Interview mode" value={mode} options={modes} onChange={setMode} />
                <Choice title="Difficulty" value={difficulty} options={difficulties} onChange={setDifficulty} />
              </div>
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800">Résumé <span className="font-normal text-slate-500">(optional)</span></span>
                  {file && <button type="button" onClick={() => setFile(null)} className="font-medium text-indigo-700 hover:underline">Remove</button>}
                </div>
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-4 transition focus-within:ring-2 focus-within:ring-indigo-500 hover:border-indigo-500 hover:bg-indigo-50 ${dragging ? "border-indigo-600 bg-indigo-100" : "border-indigo-200 bg-indigo-50/40"}`}
                  onDragOver={e => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
                  onDrop={e => { e.preventDefault(); setDragging(false); if (!busy) choose(e.dataTransfer.files[0]); }}>
                  {file ? <FileCheck2 className="shrink-0 text-emerald-600" /> : <UploadCloud className="shrink-0 text-indigo-600" />}
                  <span className="min-w-0 text-sm text-slate-800">
                    {file ? <span className="block truncate font-medium">{file.name}</span> :
                      <>Drop a PDF here or <span className="font-semibold text-indigo-700">browse files</span></>}
                    <span className="mt-0.5 block text-xs text-slate-600">Compare your skills with the job requirements.</span>
                  </span>
                  <input aria-label="Upload résumé PDF" className="sr-only" type="file" accept=".pdf"
                    onChange={e => { choose(e.target.files[0]); e.target.value = ""; }} />
                </label>
              </div>
            </fieldset>
          </div>
          <div className="shrink-0 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
            {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
            <div className="flex items-center justify-end gap-3">
              {!busy && <Button type="button" variant="outline" className="h-11 rounded-xl bg-white px-5" onClick={() => setOpen(false)}>Cancel</Button>}
              <Button disabled={busy} type="submit" className="h-11 rounded-xl bg-indigo-600 px-5 text-white shadow-sm hover:bg-indigo-700">
                {busy ? <Activity>Preparing interview</Activity> : <>Create interview <ArrowRight /></>}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
