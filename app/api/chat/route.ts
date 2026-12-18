import { NextRequest } from "next/server";
import { requireUser } from "../auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await requireUser(request);
  if (!user) return Response.json({ error: "Zaloguj się, aby korzystać z czatu." }, { status: 401 });

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "Brak klucza API. Dodaj GROQ_API_KEY w ustawieniach środowiskowych Vercel lub w pliku .env.local." },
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

    const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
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
        { error: detail.slice(0, 700) || "Groq zwrócił błąd." },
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
    return Response.json({ error: "Nie udało się połączyć z Groq." }, { status: 500 });
  }
}