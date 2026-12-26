export const modes = {
  Technical: "Test role-specific fundamentals, troubleshooting and practical decisions.",
  Behavioral: "Ask for real examples of collaboration, conflict and ownership. Evaluate situation, action and result.",
  "HR screening": "Explore motivation, role fit, career goals and communication.",
  "System design": "Explore architecture, scaling, reliability and trade-offs.",
  Coding: "Ask for algorithms, pseudocode, complexity and test cases. Answers are reviewed as text.",
  Leadership: "Explore prioritization, delegation, coaching and team decisions.",
  Mixed: "Balance role-specific skills, project experience and behavioral scenarios.",
};

export const difficulties = {
  Beginner: "Use foundational concepts and straightforward examples.",
  Intermediate: "Use practical scenarios with constraints and ask for reasoning.",
  Advanced: "Require trade-offs, edge cases and independent analysis.",
  Expert: "Use ambiguous, multi-constraint problems requiring deep expertise.",
};

export function interviewContext({ mode, difficulty }) {
  if (!Object.hasOwn(modes, mode) || !Object.hasOwn(difficulties, difficulty)) return "";
  return [mode, modes[mode], difficulty, difficulties[difficulty]].join(" ");
}

export function interviewSummary(row, data) {
  return {
    jobPosition: row.jobPosition, createdAt: row.createdAt,
    mode: data.mode, difficulty: data.difficulty, match: data.match,
  };
}
