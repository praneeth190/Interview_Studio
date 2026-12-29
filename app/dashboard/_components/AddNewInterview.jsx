"use client";
import { Activity } from "@/components/ui/LoadingPanel";

import { useId, useState } from "react";
import { Select } from "radix-ui";
import { useRouter } from "next/navigation";
import {
  UploadCloud, Plus, FileCheck2, ArrowRight, ChevronDown, AudioLines,
  Check, Cpu, MessagesSquare, Contact, Layers, SignalLow, SignalMedium, SignalHigh, Signal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { modes, difficulties } from "@/utils/interviewOptions";
import { createInterview } from "../getInterviews";

const field = "block w-full min-w-0 rounded-xl border border-input bg-background px-3.5 py-2.5 text-base font-normal leading-5 text-foreground shadow-xs outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-ring focus:ring-3 focus:ring-ring/20 sm:text-sm";
const label = "flex min-w-0 flex-col gap-1.5 text-sm font-semibold text-foreground";

const choiceIcons = {
  Technical: Cpu, Behavioral: MessagesSquare, "HR screening": Contact, Mixed: Layers,
  Beginner: SignalLow, Intermediate: SignalMedium, Advanced: SignalHigh, Expert: Signal,
};

function Choice({ title, value, options, onChange, disabled }) {
  const labelId = useId();
  const SelectedIcon = choiceIcons[value];
  return (
    <div className={label}>
      <span id={labelId}>{title}</span>
      <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
        <Select.Trigger aria-labelledby={labelId}
          className="group flex h-11 w-full items-center gap-2.5 rounded-xl border border-input bg-background px-3 text-sm font-medium text-foreground shadow-xs outline-none transition hover:border-ring focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-ring data-[state=open]:ring-3 data-[state=open]:ring-ring/15">
          <SelectedIcon aria-hidden className="size-4 text-brand" />
          <Select.Value />
          <Select.Icon asChild>
            <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content position="popper" sideOffset={6} collisionPadding={12}
            className="choice-menu z-[60] overflow-hidden rounded-2xl border bg-popover text-popover-foreground shadow-xl">
            <Select.Viewport className="p-1.5">
              {Object.entries(options).map(([name, description]) => {
                const Icon = choiceIcons[name];
                return (
                  <Select.Item key={name} value={name} textValue={name}
                    className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm outline-none transition-colors data-[highlighted]:bg-muted data-[state=checked]:bg-tint data-[state=checked]:text-brand">
                    <Icon aria-hidden className="size-4 shrink-0" />
                    <div>
                      <Select.ItemText><span className="font-medium">{name}</span></Select.ItemText>
                      <span className="mt-0.5 block text-xs leading-4 text-muted-foreground">{description}</span>
                    </div>
                    <Select.ItemIndicator className="ml-auto"><Check className="size-4" /></Select.ItemIndicator>
                  </Select.Item>
                );
              })}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

export default function AddNewInterview({ featured = false }) {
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
      message = "Could not confirm interview creation. Check your dashboard before retrying.";
      const { mockId, error } = await createInterview({ ...fields, mode, difficulty, resumeText });
      if (error) {
        setError(error);
        return;
      }
      setOpen(false);
      router.push("/dashboard/interview/" + mockId);
    } catch {
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}>
      <Button className={`h-11 rounded-xl px-5 shadow-md motion-safe:hover:-translate-y-0.5 ${featured
        ? "bg-white text-indigo-950 hover:bg-indigo-50"
        : "bg-indigo-600 text-white shadow-indigo-600/15 hover:bg-indigo-700"}`}
        onClick={() => { setFile(null); setError(""); setDragging(false); setOpen(true); }}>
        <Plus /> New interview
      </Button>
      <DialogContent showCloseButton={!busy}
        className="flex max-h-[92dvh] w-[calc(100%-2rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-3xl border-0 p-0 shadow-2xl">
        <DialogHeader className="shrink-0 border-b border-border px-5 py-5 text-left sm:px-7">
          <div className="flex items-center gap-3 pr-5">
            <AudioLines aria-hidden className="size-11 shrink-0 rounded-2xl bg-tint p-2.5 text-brand" />
            <div>
              <DialogTitle className="text-xl font-semibold tracking-tight text-foreground">New interview</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-muted-foreground">5 tailored questions · 10 minutes</DialogDescription>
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
                <Choice title="Interview mode" value={mode} options={modes} onChange={setMode} disabled={busy} />
                <Choice title="Difficulty" value={difficulty} options={difficulties} onChange={setDifficulty} disabled={busy} />
              </div>
              <div className="min-w-0">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-foreground">Résumé <span className="font-normal text-muted-foreground">(optional)</span></span>
                  {file && <button type="button" onClick={() => setFile(null)} className="font-medium text-brand hover:underline">Remove</button>}
                </div>
                <label className={`flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-4 transition focus-within:ring-2 focus-within:ring-indigo-500 hover:border-indigo-500 hover:bg-tint ${dragging ? "border-indigo-600 bg-tint" : "border-tint-border bg-tint/40"}`}
                  onDragOver={e => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
                  onDrop={e => { e.preventDefault(); setDragging(false); if (!busy) choose(e.dataTransfer.files[0]); }}>
                  {file ? <FileCheck2 className="shrink-0 text-emerald-600 dark:text-emerald-400" /> : <UploadCloud className="shrink-0 text-brand" />}
                  <span className="min-w-0 text-sm text-foreground">
                    {file ? <span className="block truncate font-medium">{file.name}</span> :
                      <>Drop a PDF here or <span className="font-semibold text-brand">browse files</span></>}
                    <span className="mt-0.5 block text-xs text-muted-foreground">Compare your skills with the job requirements.</span>
                  </span>
                  <input aria-label="Upload résumé PDF" className="sr-only" type="file" accept=".pdf"
                    onChange={e => { choose(e.target.files[0]); e.target.value = ""; }} />
                </label>
              </div>
            </fieldset>
          </div>
          <div className="shrink-0 border-t border-border bg-muted/70 px-5 py-4 sm:px-7">
            {error && <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{error}</p>}
            <div className="flex items-center justify-end gap-3">
              {!busy && <Button type="button" variant="outline" className="h-11 rounded-xl bg-background px-5" onClick={() => setOpen(false)}>Cancel</Button>}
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
