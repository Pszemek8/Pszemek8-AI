import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type ImageModel = { id: string; name?: string; description?: string };
type FreeImageModel = ImageModel & { freeProviderTags: string[] };

async function getFreeImageModels(apiKey: string): Promise<FreeImageModel[]> {
  const response = await fetch("https://openrouter.ai/api/v1/images/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Nie udało się pobrać modeli obrazów.");
  const payload = await response.json();
  const catalog: ImageModel[] = (payload.data || []).filter((model: ImageModel) => model.id.endsWith(":free"));
  const free: FreeImageModel[] = [];

  // OpenRouter exposes exact prices per provider endpoint, not just per model.
  // Only list a model when at least one endpoint has exclusively zero-cost lines.
  for (let i = 0; i < catalog.length; i += 5) {
    const batch = catalog.slice(i, i + 5);
    const results = await Promise.all(batch.map(async (model): Promise<FreeImageModel | null> => {
      const [author, ...slugParts] = model.id.split("/");
      if (!author || !slugParts.length) return null;
      const slug = slugParts.join("/");
      const endpointResponse = await fetch(
        `https://openrouter.ai/api/v1/images/models/${encodeURIComponent(author)}/${encodeURIComponent(slug)}/endpoints`,
        { headers: { Authorization: `Bearer ${apiKey}` }, cache: "no-store" }
      );
      if (!endpointResponse.ok) return null;
      const endpointPayload = await endpointResponse.json();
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
      return freeProviderTags.length ? { ...model, freeProviderTags } : null;
    }));
    free.push(...results.filter((item): item is FreeImageModel => item !== null));
  }
  return free;
}

export async function GET() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return NextResponse.json({ models: [], error: "Brak klucza OpenRouter." }, { status: 503 });
  try {
    const models = await getFreeImageModels(apiKey);
    return NextResponse.json({ models });
  } catch {
    return NextResponse.json({ models: [], error: "Nie udało się sprawdzić darmowych modeli obrazów." }, { status: 502 });
  }
}
