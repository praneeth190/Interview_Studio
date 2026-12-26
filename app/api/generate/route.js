import { auth } from "@clerk/nextjs/server";
import { generateText } from "@/utils/generateText";

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    const { prompt } = await req.json();

    if (!prompt) {
      return Response.json({ error: "Prompt missing" }, { status: 400 });
    }

    const text = await generateText(prompt);
    return Response.json({ text });

  } catch (error) {

    return Response.json(
      { error: "Generation failed" },
      { status: 500 }
    );
  }
}
