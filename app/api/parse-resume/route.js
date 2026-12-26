import { auth } from "@clerk/nextjs/server";
export const runtime = "nodejs";

// Fix DOMMatrix issue
import { DOMMatrix } from "canvas";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
global.DOMMatrix = DOMMatrix;

export async function POST(req) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Sign in required" }, { status: 401 });
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return Response.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Dynamic import AFTER DOMMatrix fix
    const { PDFParse } = await import("pdf-parse");
    const projectRequire = createRequire(process.cwd() + "/package.json");
    const parserRequire = createRequire(projectRequire.resolve("pdf-parse"));
    const worker = parserRequire.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs");
    globalThis.pdfjsWorker = await import(/* turbopackIgnore: true */ pathToFileURL(worker).href);
    const parser = new PDFParse({ data: buffer });
    try {
      const { text } = await parser.getText();
      return Response.json({ text });
    } finally {
      await parser.destroy();
    }

  } catch (error) {

    return Response.json(
      { error: "PDF parsing failed" },
      { status: 500 }
    );
  }
}
