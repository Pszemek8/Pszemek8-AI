import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Featured free conversational models. The live catalog is checked against
// OpenRouter pricing before a model is shown.
const featuredFreeModels = [
  { id: "openrouter/free", name: "⭐ OpenRouter Free — najlepszy na co dzień (sam dobiera model)" },
  { id: "prime-intellect/intellect-4:free", name: "🧠 INTELLECT-4 — złożone zadania i długie rozumowanie" },
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "🧠 Nemotron 3 Ultra — trudne problemy, planowanie i programowanie" },
  { id: "nvidia/nemotron-3.5-super-vl:free", name: "👁️ Nemotron 3.5 Super VL — analizowanie zdjęć, dokumentów i wideo" },
  { id: "nvidia/nemotron-3.5-lightning:free", name: "⚡ Nemotron 3.5 Lightning — szybkie zadania i agenci AI" },
  { id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", name: "🎧 Nemotron 3 Nano Omni — zdjęcia, dźwięk i wideo" },
  { id: "z-ai/glm-5.3:free", name: "💻 GLM 5.3 — pisanie i naprawianie kodu" },
  { id: "~z-ai/glm-latest:free", name: "💻 GLM Latest — programowanie i trudniejsze zadania" },
  { id: "google/gemma-4-31b-it:free", name: "📚 Gemma 4 31B — wiedza, analiza i programowanie" },
  { id: "google/gemma-4-26b-a4b-it:free", name: "💬 Gemma 4 26B — codzienny czat i analiza obrazów" },
  { id: "qwen/qwen-2.5-72b-instruct:free", name: "🐉 Qwen 2.5 72B — Świetny do ogólnych rozmów i zadań" },
  { id: "qwen/qwen-2.5-coder-32b-instruct:free", name: "💻 Qwen 2.5 Coder 32B — Kozak do programowania i pisania kodu" },
  { id: "liquid/lfm-3-1.7b:free", name: "⚡ LFM 3 1.7B — krótkie, szybkie odpowiedzi" },
  { id: "recursive/flint-v1.1:free", name: "🛠️ Flint 1.1 — praca z kodem i poprawianie błędów" },
  { id: "~recursive/flint-latest:free", name: "🛠️ Flint Latest — programowanie i praca nad projektami" }
];

const fallbackModels = [...featuredFreeModels];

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
      .filter((item: { id?: string; name?: string; pricing?: { prompt?: string; completion?: string } }) => {
        const id = item.id || "";
        const name = item.name || "";
        const promptPrice = Number(item.pricing?.prompt);
        const completionPrice = Number(item.pricing?.completion);
        return Boolean(id) &&
          promptPrice === 0 &&
          completionPrice === 0 &&
          !/lyria|embedding|moderation|whisper|transcription|toolcall/i.test(`${id} ${name}`);
      })
      .map((item: { id: string; name?: string }) => {
        const id = item.id.toLowerCase();
        let use = "💬 do ogólnych rozmów";
        if (id.includes("nemotron-3.5-super-vl")) use = "👁️ do analizy zdjęć, dokumentów i wideo";
        else if (id.includes("nano-omni")) use = "🎧 do analizy zdjęć, dźwięku i wideo";
        else if (id.includes("nemotron-3-ultra")) use = "🧠 do trudnych problemów, planowania i kodu";
        else if (id.includes("glm")) use = "💻 do programowania i złożonych zadań";
        else if (id.includes("flint")) use = "🛠️ do pisania i poprawiania kodu";
        else if (id.includes("gemma")) use = "📚 do wiedzy, analizy i codziennej pomocy";
        else if (id.includes("lfm")) use = "⚡ do krótkich, szybkich odpowiedzi";
        else if (id.includes("lightning")) use = "⚡ do szybkich zadań";
        return { id: item.id, name: `${item.name || item.id} — ${use}` };
      });

    const liveIds = new Set(liveModels.map((item: { id: string }) => item.id));
    const featured = featuredFreeModels.filter(item =>
      item.id === "openrouter/free" || liveIds.has(item.id)
    );
    const featuredIds = new Set(featured.map(item => item.id));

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
