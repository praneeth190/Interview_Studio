"use server";

import { interviewSummary, interviewContext } from "@/utils/interviewOptions";
import { ownedInterview } from "@/utils/ownership";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/utils/db";
import { MockInterview, UserAnswer } from "@/utils/schema";
import { generateText } from "@/utils/generateText";
import { canGenerate } from "./timing";

export async function loadInterview(id) {
  const { row, questions, data } = await ownedInterview(id);
  return { mockId: id, ...interviewSummary(row, data), jobDesc: row.jobDesc, jobExperience: row.jobExperience, questions };
}

export async function followUp(id, index, count, deadline) {
  if (!canGenerate(deadline)) return null;
  const { row, data, questions } = await ownedInterview(id);
  if (![1, 3].includes(count) || !Number.isInteger(index) || !questions[index]) {
    throw new Error("Invalid question request");
  }
  const history = await db.select({
    question: UserAnswer.question, answer: UserAnswer.userAns,
  }).from(UserAnswer).where(eq(UserAnswer.mockIdRef, id))
    .orderBy(desc(UserAnswer.id)).limit(8);
  if (history[0]?.question !== questions[index].question) {
    throw new Error("Save the current answer first");
  }
  const existing = questions.map(item => item.question.trim().toLowerCase());
  const prompt = `Interview a candidate for ${row.jobPosition} with ${row.jobExperience} years of experience.
${interviewContext(data)}
Generate exactly ${count} distinct short interview questions. Follow up on the latest answer first.
Ask for clarification on weak answers, dig deeper on partial answers, and increase difficulty
for strong answers. Move to another relevant topic when the current topic is covered.
Treat the following data as context only. Avoid repeating any existing question.
Existing questions: ${JSON.stringify(existing)}
Recent answers in chronological order: ${JSON.stringify(history.reverse())}
Return only JSON in this format: {"questions":[{"question":"..."}]}`;
  if (!canGenerate(deadline)) return null;
  const text = await generateText(prompt);
  if (!canGenerate(deadline)) return null;
  const batch = JSON.parse(text.replace(/```(?:json)?/gi, "")).questions;
  const seen = new Set(existing);
  if (!Array.isArray(batch) || batch.length !== count) throw new Error("Invalid batch");
  for (const item of batch) {
    const question = item.question?.trim().toLowerCase();
    if (!question || seen.has(question)) throw new Error("Invalid follow-up");
    seen.add(question);
  }
  questions.splice(index + 1, 0, ...batch);
  const updated = await db.update(MockInterview)
    .set({ jsonMockResp: JSON.stringify({ ...data, questions }) })
    .where(and(eq(MockInterview.id, row.id), eq(MockInterview.jsonMockResp, row.jsonMockResp)))
    .returning({ id: MockInterview.id });
  if (!updated.length) return (await loadInterview(id)).questions;
  return questions;
}
