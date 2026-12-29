export default function ResumeMatch({ match }) {
  if (!match) return null;
  return (
    <section className="mb-6 rounded-2xl border bg-background p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Résumé match</h2>
        <strong className="text-2xl text-brand">{match.score}%</strong>
      </div>
      <div className="mt-3 h-2 rounded-full bg-muted">
        <div style={{width: match.score + "%"}} className="score-fill h-full rounded-full bg-indigo-500" />
      </div>
      <p className="my-3 text-sm text-muted-foreground">AI found evidence for {match.matched.length} of {match.matched.length + match.missing.length} job requirements.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[["Supported by your résumé", match.matched], ["Missing evidence", match.missing]].map(([label, items]) => (
          <div key={label}>
            <h3 className="mb-2 text-sm font-semibold">{label}</h3>
            <p className="text-sm text-muted-foreground">{items.join(" · ") || "None identified"}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-tint p-3 text-sm text-brand">{match.suggestion}</p>
    </section>
  );
}
