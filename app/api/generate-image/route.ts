import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Brak klucza OpenRouter." }, { status: 503 });

  try {
    const { model, prompt } = await request.json();
    if (typeof model !== "string" || typeof prompt !== "string" || !prompt.trim()) {
      return NextResponse.json({ error: "Wpisz opis obrazka i wybierz model." }, { status: 400 });
    }
    if (prompt.length > 3000) return NextResponse.json({ error: "Opis może mieć maksymalnie 3000 znaków." }, { status: 400 });

    // Re-check the selected model's exact endpoint pricing before every generation.
    const [author, ...slugParts] = model.split("/");
    if (!author || !slugParts.length) return NextResponse.json({ error: "Nieprawidłowy model." }, { status: 400 });
    const slug = slugParts.join("/");
    const check = await fetch(
      `https://openrouter.ai/api/v1/images/models/${encodeURIComponent(author)}/${encodeURIComponent(slug)}/endpoints`,
      { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" }
    );
    if (!check.ok) return NextResponse.json({ error: "Nie można potwierdzić ceny tego modelu." }, { status: 403 });
    const endpointPayload = await check.json();
    const endpoints = endpointPayload.data?.endpoints || endpointPayload.endpoints || [];
    const freeProviderTags = endpoints
      .filter((endpoint: any) =>
        typeof endpoint.provider_tag === "string" &&
        endpoint.provider_tag.length > 0 &&
        Array.isArray(endpoint.pricing) &&
        endpoint.pricing.length > 0 &&
        endpoint.pricing.every((line: any) => Number(line.cost_usd) === 0)
      )
      .map((endpoint: any) => endpoint.provider_tag);
    if (!model.endsWith(":free") || !freeProviderTags.length) {
      return NextResponse.json({ error: "Ten model nie ma potwierdzonej ceny 0 zł. Generowanie zostało zablokowane." }, { status: 403 });
    }

    const response = await fetch("https://openrouter.ai/api/v1/images", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        prompt: prompt.trim(),
        response_format: "url",
        provider: { only: freeProviderTags, allow_fallbacks: false }
      })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Nie udało się wygenerować obrazka." }, { status: response.status });
    }
    const image = data.data?.[0]?.url ||
      (data.data?.[0]?.b64_json ? `data:image/png;base64,${data.data[0].b64_json}` : null);
    if (!image) return NextResponse.json({ error: "Model nie zwrócił obrazka." }, { status: 502 });
    return NextResponse.json({ image, usage: data.usage || null });
  } catch {
    return NextResponse.json({ error: "Wystąpił błąd podczas generowania obrazka." }, { status: 500 });
  }
}
