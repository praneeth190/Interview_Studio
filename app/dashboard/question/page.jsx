import { modes } from "@/utils/interviewOptions";
import AddNewInterview from "../_components/AddNewInterview";

const examples = {
  Technical: "How would you isolate the cause of a sudden increase in API latency?",
  Behavioral: "Tell me about a disagreement with a teammate. What changed after your conversation?",
  "HR screening": "What are you hoping to learn in your next role?",
  Mixed: "Which trade-off in your last project would you revisit today, and why?",
};

export default function QuestionsPage() {
  return (
    <main className="py-10">
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1>Practice questions</h1>
        <AddNewInterview />
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {Object.keys(modes).map(mode => (
          <article key={mode} className="rounded-2xl border bg-background p-6">
            <h2 className="mb-3 text-sm font-semibold text-brand">{mode}</h2>
            <p className="text-lg leading-relaxed">{examples[mode]}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
