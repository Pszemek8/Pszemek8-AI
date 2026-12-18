import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch("https://openrouter.ai/api/v1/models", {
      headers: { "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000", "X-Title": "Pszemek8 AI" },
      next: { revalidate: 3600 }
    });
    if (!response.ok) throw new Error("OpenRouter models unavailable");
    const data = await response.json();
    const models = (data.data || [])
      .filter((model: { id: string; name?: string; architecture?: { modality?: string }; pricing?: { prompt?: string; completion?: string } }) =>
        model.id && (!model.architecture?.modality || model.architecture.modality.includes("text")))
      .map((model: { id: string; name?: string; pricing?: { prompt?: string; completion?: string } }) => ({
        id: model.id, name: model.name || model.id,
        pricing: model.pricing ? { prompt: model.pricing.prompt, completion: model.pricing.completion } : undefined
      }))
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));
    return NextResponse.json({ models });
  } catch {
    return NextResponse.json({ models: [
      { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash" },
      { id: "anthropic/claude-3.7-sonnet", name: "Claude 3.7 Sonnet" },
      { id: "deepseek/deepseek-chat-v3-0324", name: "DeepSeek V3" },
      { id: "openai/gpt-4o-mini", name: "GPT-4o mini" }
    ] });
  }
}