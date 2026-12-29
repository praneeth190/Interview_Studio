import { getInterviews } from "./getInterviews";
import AddNewInterview from "./_components/AddNewInterview";
import InterviewList from "./_components/interviewList";

export default async function Dashboard() {
  const { name, data } = await getInterviews();

  return (
    <main className="py-6 sm:py-9">
      <header className="studio-welcome relative isolate mb-6 overflow-hidden rounded-3xl p-6 text-white sm:p-9">
        <div className="welcome-prism" aria-hidden="true">
          <span /><span /><span /><span /><span />
        </div>
        <div className="relative max-w-xl sm:w-3/5">
          <h1 className="text-3xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-4xl">
            {name ? <>Welcome back, <span className="text-indigo-200">{name}</span></> : "Welcome to Interview Studio"}
          </h1>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-indigo-100 sm:text-base">
            Practice five questions tailored to your next role in ten minutes.
          </p>
          <AddNewInterview featured />
        </div>
      </header>
      <InterviewList interviewList={data} />
    </main>
  );
}
