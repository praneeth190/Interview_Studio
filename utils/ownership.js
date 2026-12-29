import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "./db";
import { MockInterview } from "./schema";

export async function identity() {
  const user = await currentUser();
  const primary = user?.primaryEmailAddress;
  if (primary?.verification?.status !== "verified") throw new Error("Verified sign-in required");
  const name = user.username || user.firstName || user.lastName || primary.emailAddress.split("@")[0];
  return { id: user.id, email: primary.emailAddress, name };
}

export function owns(user) {
  return or(eq(MockInterview.ownerId, user.id),
    and(isNull(MockInterview.ownerId), eq(MockInterview.createdBy, user.email)));
}

export async function ownedInterview(id) {
  const user = await identity();
  const [row] = await db.select().from(MockInterview)
    .where(and(eq(MockInterview.mockId, id), owns(user)));
  if (!row) throw new Error("Interview unavailable");
  const data = JSON.parse(row.jsonMockResp);
  const questions = data.questions ?? [data];
  if (!questions.length || !questions.every(item => item.question?.trim())) {
    throw new Error("Invalid interview");
  }
  return { row, data, questions, user };
}
