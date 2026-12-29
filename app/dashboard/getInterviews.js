"use server";

import { interviewSummary } from "@/utils/interviewOptions";
import { prepareInterview } from "@/utils/prepareInterview";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/utils/db";
import { MockInterview, UserAnswer } from "@/utils/schema";
import { identity, ownedInterview, owns } from "@/utils/ownership";

export async function getInterviews() {
  const user = await identity();
  const owner = owns(user);
  const interviewQuery = db.select({
    mockId: MockInterview.mockId, jobPosition: MockInterview.jobPosition,
    jobExperience: MockInterview.jobExperience, createdAt: MockInterview.createdAt,
    mode: sql`${MockInterview.jsonMockResp}::json ->> 'mode'`,
    difficulty: sql`${MockInterview.jsonMockResp}::json ->> 'difficulty'`,
  }).from(MockInterview).where(owner).orderBy(desc(MockInterview.id));
  const scoreQuery = db.select({
    mockId: UserAnswer.mockIdRef, rating: UserAnswer.rating,
    communication: sql`case when ${UserAnswer.details}->>'recorded' = 'true' then ${UserAnswer.communicationScore} end`,
    confidence: UserAnswer.confidenceScore,
  }).from(UserAnswer).innerJoin(MockInterview, eq(UserAnswer.mockIdRef, MockInterview.mockId))
    .where(owner).orderBy(asc(UserAnswer.id));
  try {
    const [interviews, scores] = await db.batch([interviewQuery, scoreQuery]);
    return { name: user.name, data: { interviews, scores } };
  } catch {
    return { name: user.name, data: null };
  }
}

export async function createInterview(input) {
  const user = await identity();
  const { jobPosition, jobDesc, jobExperience } = input;
  let data;
  try {
    data = await prepareInterview(input);
  } catch (error) {
    console.warn("Interview generation failed", error.status ?? error.name);
    if (error.status === 429) {
      const wait = error.retryAt ? Math.max(1, Math.ceil((error.retryAt - Date.now()) / 60000)) : null;
      return { error: wait ? `AI usage limit reached. Retry in about ${wait} min.` : "AI usage limit reached. Try again later." };
    }
    return { error: "The AI service could not generate questions. Try again shortly." };
  }
  if (data.error) return data;
  const mockId = crypto.randomUUID();
  await db.insert(MockInterview).values({
    mockId, jobPosition, jobDesc, jobExperience, ownerId: user.id, createdBy: user.email,
    createdAt: new Date().toLocaleDateString("en-GB").replaceAll("/", "-"),
    jsonMockResp: JSON.stringify(data),
  });
  return { mockId };
}

export async function getFeedback(id) {
  const { row, data } = await ownedInterview(id);
  const answers = await db.select().from(UserAnswer).where(eq(UserAnswer.mockIdRef, id)).orderBy(UserAnswer.id);
  // Older answers have no reliable input-source information.
  const reviewed = answers.map(answer => answer.details?.recorded === true
    ? answer : { ...answer, communicationScore: null });
  return { answers: reviewed, summary: interviewSummary(row, data) };
}
