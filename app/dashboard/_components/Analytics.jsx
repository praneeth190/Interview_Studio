import Link from "next/link";

function average(rows, field) {
  const values = rows.filter(row => row[field] != null && row[field] !== "")
    .map(row => Number(String(row[field]).split("/")[0]))
    .filter(n => Number.isFinite(n) && n >= 0 && n <= 10);
  if (!values.length) return null;
  return (values.reduce((sum, n) => sum + n, 0) / values.length).toFixed(1);
}

export default function Analytics({ interviews, scores }) {
  const byInterview = new Map();
  for (const score of scores) {
    if (!byInterview.has(score.mockId)) byInterview.set(score.mockId, []);
    byInterview.get(score.mockId).push(score);
  }
  const sessions = interviews.filter(item => byInterview.has(item.mockId));
  const recent = sessions.map(item => ({
    ...item, average: average(byInterview.get(item.mockId), "rating"),
  })).filter(item => item.average !== null).slice(0, 6).reverse();
  const pending = scores.filter(item => item.rating == null).length;
  const metrics = [
    ["Interviews with answers", sessions.length],
    ["Answers saved", scores.length],
    ["Average rating", average(scores, "rating")],
    ["Communication", average(scores, "communication")],
    ["Confidence in wording", average(scores, "confidence")],
  ];

  return (
    <section className="mb-10 text-zinc-900">
      <h2 className="mb-4 text-xl font-semibold">Performance</h2>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map(([label, value], index) => (
          <div key={label} className="rounded-xl border border-zinc-200 bg-white p-4">
            <dt className="text-sm text-zinc-600">{label}</dt>
            <dd className="mt-2 text-2xl font-semibold tabular-nums">
              {value ?? "—"}
              {index >= 2 && value !== null && <span className="text-sm text-zinc-500"> / 10</span>}
            </dd>
          </div>
        ))}
      </dl>
      {pending > 0 && <p className="mt-3 text-sm">{pending} awaiting scores. Open feedback to retry.</p>}
      {recent.length > 0 && (
        <div className="mt-4 rounded-xl border border-zinc-200 bg-white p-5">
          <h3 className="mb-4 font-semibold">Recent interview averages · oldest to newest</h3>
          {recent.map(item => (
            <Link key={item.mockId} href={`/dashboard/interview/${item.mockId}/feedback`}
              className="grid grid-cols-[minmax(0,1fr)_2fr_3rem] items-center gap-3 py-2 hover:text-indigo-700">
              <span className="truncate text-sm">{item.jobPosition}<small className="block">{item.createdAt}</small></span>
              <span className="h-2 rounded-full bg-indigo-50">
                <span className="block h-full rounded-full bg-indigo-600" style={{width: item.average * 10 + "%"}} />
              </span>
              <strong className="text-right tabular-nums">{item.average}</strong>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
