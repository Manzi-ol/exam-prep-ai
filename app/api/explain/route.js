import { NextResponse } from "next/server";
import { explainWithFallback } from "../../../lib/enrich.mjs";
import { getQuestion } from "../../../lib/questions-server.mjs";

export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch (err) {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = getQuestion(body.id);
  if (!question) {
    return NextResponse.json({ error: "Unknown question id." }, { status: 404 });
  }

  const result = await explainWithFallback(question, { env: process.env });
  return NextResponse.json({
    id: question.id,
    text: result.text,
    source: result.source,
    reason: result.reason || null,
  });
}