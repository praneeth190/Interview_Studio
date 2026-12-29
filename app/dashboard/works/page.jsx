import AddNewInterview from "../_components/AddNewInterview";

const steps = [
  ["Set your goal", "Choose a role, experience level, interview mode and difficulty. Paste the job description to tailor your five opening questions."],
  ["Compare your résumé", "Attach a PDF to see which job requirements it supports. The match percentage is an AI estimate of requirements covered, not a hiring prediction."],
  ["Practice for ten minutes", "Test your microphone and camera, then record or type an answer. Save each answer before moving on. Ask a follow-up to explore a topic in more depth."],
  ["Review your answers", "Expand each question for scores, strengths, gaps and an example answer. Retry pending scores and download your report as a PDF."],
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-3xl py-10">
      <h1>How it works</h1>
      <ol className="my-7 divide-y rounded-2xl border bg-background px-6">
        {steps.map(([title, description], index) => (
          <li key={title} className="flex gap-4 py-6">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-tint text-sm font-semibold text-brand">{index + 1}</span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
            </div>
          </li>
        ))}
      </ol>
      <AddNewInterview />
    </main>
  );
}
