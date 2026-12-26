export function buildReport(summary, answers, average) {
  const { jobPosition, createdAt, mode, difficulty, match } = summary;
  const content = [
    { text: "INTERVIEW STUDIO    /    PERFORMANCE REPORT", style: "label" },
    { text: jobPosition, fontSize: 24, bold: true },
    [mode, difficulty, createdAt].filter(Boolean).join("   ·   "),
    { text: "Overall rating: " + (average === "Pending" ? average : average + "/10") +
      "     |     Answers: " + answers.length, style: "heading" },
  ];
  function section(label, text) {
    if (text) content.push({ text: label, style: "label" }, { text: String(text) });
  }
  if (match) {
    section("Résumé match: " + match.score + "%", match.suggestion);
    section("Supported requirements", match.matched.join(", ") || "None identified");
    section("Missing evidence", match.missing.join(", ") || "None identified");
  }
  answers.forEach((answer, index) => {
    const details = answer.details ?? {};
    content.push({ text: (index + 1) + ". " + answer.question, style: "heading" });
    const scores = Object.entries({
      Overall: answer.rating, Communication: answer.communicationScore,
      "Confidence in wording": answer.confidenceScore, Accuracy: details.accuracy,
      Relevance: details.relevance, Completeness: details.completeness,
    }).filter(([,value]) => value != null);
    content.push({text: scores.map(([label, value]) => label + ": " + String(value).split("/")[0] + "/10")
      .join("    ·    ") || "Scoring pending", color: "#4338ca" });
    section("Your answer", answer.userAns);
    section("Feedback", answer.feedback);
    section("Strengths", details.strengths);
    section("What to improve", details.gaps);
    section("Example answer", details.improvedAnswer);
    section("Practice exercise", details.practice);
  });
  return {
    info: { title: jobPosition + " interview report" },
    pageSize: "A4", pageMargins: [44, 40, 44, 48],
    defaultStyle: { fontSize: 10, lineHeight: 1.35, color: "#253550" },
    styles: {
      label: { bold: true, fontSize: 10, color: "#4338ca", margin: [0, 10, 0, 3] },
      heading: { bold: true, fontSize: 14, color: "#101d39", margin: [0, 18, 0, 5] },
    },
    footer: (page, total) => ({text: "Interview Studio    /    " + page + " of " + total,
      alignment: "right", margin: [0, 12, 44, 0], color: "#64748b", fontSize: 9}),
    content,
  };
}

export async function downloadReport(summary, answers, average, id) {
  const [pdf, fonts] = await Promise.all([import("pdfmake/build/pdfmake"), import("pdfmake/build/vfs_fonts")]);
  pdf.default.addVirtualFileSystem(fonts.default);
  pdf.default.createPdf(buildReport(summary, answers, average)).download("Interview-" + id + ".pdf");
}
