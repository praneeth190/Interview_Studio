import AddNewInterview from "./_components/AddNewInterview";
import InterviewList from "./_components/interviewList";

export default function Dashboard() {
  return (
    <main className="py-10">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h1>Interview dashboard</h1>
          <p className="mt-2 text-slate-600">Review your progress and plan your next practice session.</p>
        </div>
        <AddNewInterview />
      </header>
      <InterviewList />
    </main>
  );
}
