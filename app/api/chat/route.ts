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

    const safeMessages = messages.slice(-40).map((message: { role: string; content: string }) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: String(message.content).slice(0, 20000)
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
        messages: safeMessages,
        temperature: Math.min(2, Math.max(0, Number(temperature ?? 0.7))),
        stream: true
      })
    });

    if (!upstream.ok) {
      const detail = await upstream.text();
      return Response.json(
        { error: detail.slice(0, 700) || "OpenRouter zwrócił błąd." },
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