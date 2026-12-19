import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Brak klucza API. Dodaj OPENROUTER_API_KEY w ustawieniach środowiskowych Vercel lub w pliku .env.local." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const { messages, model, temperature } = body;

    if (typeof model !== "string" || !Array.isArray(messages) || messages.length === 0) {
      return Response.json({ error: "Nieprawidłowe dane wiadomości." }, { status: 400 });
    }

    // Accept only OpenRouter free routing or explicitly free model IDs.
    if (model !== "openrouter/free" && !model.endsWith(":free")) {
      return Response.json({ error: "Ten model nie jest oznaczony jako darmowy. Wybierz model z listy darmowych." }, { status: 403 });
    }
    const isNanoBanana = false;
    // Keep recent context bounded so requests do not unexpectedly consume huge credit amounts.
    const safeMessages = messages.slice(-12).map((message: { role: string; content: string }) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content).slice(0, 6000)
    }));

    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://pszemek8-ai.vercel.app",
        "X-Title": "Pszemek8 AI"
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: "Zawsze odpowiadaj po polsku, niezależnie od języka wiadomości użytkownika. Jeśli użytkownik poprosi o tekst w innym języku, możesz przygotować sam tekst do skopiowania w tym języku, ale wyjaśnienia i cała pozostała komunikacja mają być po polsku. Zachowuj oryginalne nazwy własne, nazwy technologii i fragmenty kodu, gdy jest to potrzebne."
          },
          ...safeMessages
        ],
        temperature: Math.min(2, Math.max(0, Number(temperature ?? 0.7))),
        ...(isNanoBanana
          ? { modalities: ["image", "text"], stream: false }
          : { max_tokens: 4096, stream: true })
      })
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      let friendly = "OpenRouter zwrócił błąd. Spróbuj ponownie za chwilę.";
      if (upstream.status === 402) {
        friendly = "OpenRouter nie ma wystarczającego budżetu na to żądanie. Wybierz model z darmowym dostępem albo spróbuj krótszej wiadomości.";
      } else if (upstream.status === 429) {
        friendly = "Model jest chwilowo przeciążony lub osiągnięto limit zapytań. Spróbuj ponownie później.";
      } else if (upstream.status === 400 && isNanoBanana) {
        friendly = "Nano Banana nie przyjął tego żądania. Sprawdź, czy model jest dostępny na Twoim koncie OpenRouter.";
      }
      return Response.json(
        { error: friendly, detail: detail.slice(0, 500) },
        { status: upstream.status }
      );
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive"
      }
    });
  } catch {
    return Response.json({ error: "Nie udało się połączyć z OpenRouter." }, { status: 500 });
  }
}