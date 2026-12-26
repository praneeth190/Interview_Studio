"use server";

import { interviewSummary } from "@/utils/interviewOptions";
import { prepareInterview } from "@/utils/prepareInterview";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/utils/db";
import { MockInterview, UserAnswer } from "@/utils/schema";
import { identity, ownedInterview, owns } from "@/utils/ownership";

export async function getInterviews() {
  const owner = owns(await identity());
  const interviews = await db.select({
    mockId: MockInterview.mockId, jobPosition: MockInterview.jobPosition,
    jobExperience: MockInterview.jobExperience, createdAt: MockInterview.createdAt,
    mode: sql`${MockInterview.jsonMockResp}::json ->> 'mode'`,
    difficulty: sql`${MockInterview.jsonMockResp}::json ->> 'difficulty'`,
  }).from(MockInterview).where(owner).orderBy(desc(MockInterview.id));
  const scores = await db.select({
    mockId: UserAnswer.mockIdRef, rating: UserAnswer.rating,
    communication: UserAnswer.communicationScore, confidence: UserAnswer.confidenceScore,
  }).from(UserAnswer).innerJoin(MockInterview, eq(UserAnswer.mockIdRef, MockInterview.mockId))
    .where(owner).orderBy(asc(UserAnswer.id));
  return { interviews, scores };
}

export async function createInterview(input) {
  const user = await identity();
  const { jobPosition, jobDesc, jobExperience } = input;
  const data = await prepareInterview(input);
  const mockId = crypto.randomUUID();
  await db.insert(MockInterview).values({
    mockId, jobPosition, jobDesc, jobExperience, ownerId: user.id, createdBy: user.email,
    createdAt: new Date().toLocaleDateString("en-GB").replaceAll("/", "-"),
    jsonMockResp: JSON.stringify(data),
  });
  return mockId;
}

export async function getFeedback(id) {
  const { row, data } = await ownedInterview(id);
  const answers = await db.select().from(UserAnswer).where(eq(UserAnswer.mockIdRef, id)).orderBy(UserAnswer.id);
  return { answers, summary: interviewSummary(row, data) };
}
