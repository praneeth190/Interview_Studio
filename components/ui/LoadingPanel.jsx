import { AudioLines, LoaderCircle } from "lucide-react";

export function Activity({ children }) {
  return (
    <span role="status" className="inline-flex items-center justify-center gap-2">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />{children}
    </span>
  );
}

export default function LoadingPanel({ title = "Opening Interview Studio", compact = false }) {
  return (
    <section role="status" aria-live="polite" className={compact ? "py-4" : "mx-auto max-w-5xl px-4 py-12"}>
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-9">
        <div className="flex items-center gap-4">
          <AudioLines aria-hidden className="size-11 rounded-2xl bg-indigo-50 p-2.5 text-indigo-600" />
          <h2 className="font-semibold tracking-tight text-slate-800">{title}</h2>
          <LoaderCircle aria-hidden className="ml-auto size-5 text-indigo-600 motion-safe:animate-spin" />
        </div>
        <div aria-hidden className="mt-7 space-y-4 motion-safe:animate-pulse">
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map(i => <div key={i} className="h-20 rounded-2xl bg-slate-100" />)}
          </div>
          {["72%", "55%", "64%"].map(width => (
            <div key={width} className="flex items-center gap-4 border-t border-slate-100 pt-4">
              <div className="size-8 rounded-lg bg-slate-100" />
              <div style={{width}} className="h-3 rounded-full bg-slate-100" />
              <div className="ml-auto h-4 w-12 rounded-full bg-indigo-50" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
