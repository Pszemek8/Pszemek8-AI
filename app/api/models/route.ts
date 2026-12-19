import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const fallbackModels = [
  { id: "openai/gpt-oss-20b", name: "OpenAI: GPT OSS 20B" },
  { id: "openai/gpt-oss-120b", name: "OpenAI: GPT OSS 120B" }
];

export async function GET() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ models: fallbackModels });

  try {
    const response = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: "no-store"
    });
    if (!response.ok) throw new Error("OpenRouter models unavailable");

    const data = await response.json();
    const models = (data.data || [])
      .filter((item: { id?: string; name?: string }) =>
        item.id && !/embedding|moderation|whisper|transcription/i.test(item.id)
      )
      .map((item: { id: string; name?: string }) => ({
        id: item.id,
        name: item.name || item.id
      }))
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));

    return NextResponse.json({ models: models.length ? models : fallbackModels });
  } catch {
    return NextResponse.json({ models: fallbackModels });
  }
}