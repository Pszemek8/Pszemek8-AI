import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// A small featured set of conversational free models. The live catalog below
// remains available too, so newly added OpenRouter models appear automatically.
const featuredFreeModels = [
  { id: "openrouter/free", name: "✨ OpenRouter Free (automatyczny wybór)" },
  { id: "google/gemini-nano-banana-3", name: "🖼️ Generowanie obrazów — Nano Banana 3 (płatny, do 4K)" },
  { id: "prime-intellect/intellect-4:free", name: "Prime Intellect: INTELLECT-4 (free)" },
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "NVIDIA: Nemotron 3 Ultra (free)" },
  { id: "nvidia/nemotron-3.5-super-vl:free", name: "NVIDIA: Nemotron 3.5 Super VL (free)" },
  { id: "nvidia/nemotron-3.5-lightning:free", name: "NVIDIA: Nemotron 3.5 Lightning (free)" },
  { id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", name: "NVIDIA: Nemotron 3 Nano Omni (free)" },
  { id: "z-ai/glm-5.3:free", name: "Z.ai: GLM 5.3 (free)" },
  { id: "~z-ai/glm-latest:free", name: "Z.ai: GLM Latest (free)" },
  { id: "google/gemma-4-31b-it:free", name: "Google: Gemma 4 31B (free)" },
  { id: "google/gemma-4-26b-a4b-it:free", name: "Google: Gemma 4 26B (free)" },
  { id: "liquid/lfm-3-1.7b:free", name: "LiquidAI: LFM 3 1.7B (free)" },
  { id: "recursive/flint-v1.1:free", name: "Recursive: Flint 1.1 (free)" },
  { id: "~recursive/flint-latest:free", name: "Recursive: Flint Latest (free)" }
];

const fallbackModels = [
  ...featuredFreeModels,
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
    const liveModels = (data.data || [])
      .filter((item: { id?: string; name?: string }) =>
        item.id && !/embedding|moderation|whisper|transcription|toolcall/i.test(item.id)
      )
      .map((item: { id: string; name?: string }) => ({
        id: item.id,
        name: item.name || item.id
      }));

    const liveIds = new Set(liveModels.map((item: { id: string }) => item.id));
    const featured = featuredFreeModels.filter(item =>
      item.id === "openrouter/free" || liveIds.has(item.id)
    );
    const featuredIds = new Set(featured.map(item => item.id));

    // Put well-known providers near the top without hiding any other live models.
    const providerPatterns = [
      /^(meta-llama|meta)\//i,
      /^deepseek\//i,
      /^anthropic\//i,
      /^(amazon|amazon-nova)\//i
    ];
    const providerModels = liveModels
      .filter((item: { id: string }) =>
        !featuredIds.has(item.id) &&
        providerPatterns.some(pattern => pattern.test(item.id))
      )
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));
    const providerIds = new Set(providerModels.map((item: { id: string }) => item.id));
    const rest = liveModels
      .filter((item: { id: string }) => !featuredIds.has(item.id) && !providerIds.has(item.id))
      .sort((a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name));

    return NextResponse.json({ models: [...featured, ...providerModels, ...rest] });
  } catch {
    return NextResponse.json({ models: fallbackModels });
  }
}