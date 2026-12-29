export const modes = {
  Technical: "Role-specific skills and troubleshooting",
  Behavioral: "Teamwork, ownership and conflict",
  "HR screening": "Motivation, role fit and career goals",
  Mixed: "Skills, projects and work experiences",
};

// Keep the original context when reviewing or resuming older interviews.
const previousModes = {
  "System design": "Explore architecture, scaling, reliability and trade-offs.",
  Coding: "Ask for algorithms, pseudocode, complexity and test cases. Answers are reviewed as text.",
  Leadership: "Explore prioritization, delegation, coaching and team decisions.",
};

export const difficulties = {
  Beginner: "Use foundational concepts and straightforward examples.",
  Intermediate: "Use practical scenarios with constraints and ask for reasoning.",
  Advanced: "Require trade-offs, edge cases and independent analysis.",
  Expert: "Use ambiguous, multi-constraint problems requiring deep expertise.",
};

export function interviewContext({ mode, difficulty }) {
  const options = Object.hasOwn(modes, mode) ? modes : previousModes;
  if (!Object.hasOwn(options, mode) || !Object.hasOwn(difficulties, difficulty)) return "";
  return [mode, options[mode], difficulty, difficulties[difficulty]].join(". ");
}

export function interviewSummary(row, data) {
  return {
    jobPosition: row.jobPosition, createdAt: row.createdAt,
    mode: data.mode, difficulty: data.difficulty, match: data.match,
  };
}
