import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "../auth";

export const dynamic = "force-dynamic";

const fallbackModels = [
  { id: "openai/gpt-oss-20b", name: "GPT OSS 20B" },
  { id: "openai/gpt-oss-120b", name: "GPT OSS 120B" }
];

export async function GET(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Zaloguj się, aby zobaczyć modele." }, { status: 401 });

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return NextResponse.json({ models: fallbackModels });

  try {
    const response = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("Groq models unavailable");

    const data = await response.json();
    const models = (data.data || [])
      .filter((item: { id?: string; active?: boolean }) =>
        item.id &&
        item.active !== false &&
        !/whisper|guard|embedding|moderation|speech|transcription/i.test(item.id)
      )
      .map((item: { id: string }) => ({ id: item.id, name: item.id }))
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));

    return NextResponse.json({ models: models.length ? models : fallbackModels });
  } catch {
    return NextResponse.json({ models: fallbackModels });
  }
}