"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Bot, Plus, Send, Sparkles, User, MessageSquare, SlidersHorizontal, Square, Star, Trash2, Download } from "lucide-react";

type Model = { id: string; name: string };
type Message = { role: "user" | "assistant"; content: string; images?: string[] };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number };

const starterPrompts = [
  "Wyjaśnij mi, jak działa sztuczna inteligencja 🤖",
  "Wymyśl pomysł na fajną grę 2D",
  "Napisz prostą stronę internetową w HTML",
  "Pomóż mi rozwiązać trudny problem"
];

export default function Home() {
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("google/gemma-4-26b-a4b-it:free");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [temperature, setTemperature] = useState(0.7);
  const [showSettings, setShowSettings] = useState(false);
  const [favoriteModels, setFavoriteModels] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const activeChat = chats.find(chat => chat.id === activeId);
  const messages = activeChat?.messages || [];

  useEffect(() => {
    const loadModels = () => {
      fetch("/api/models")
        .then(r => r.ok ? r.json() : Promise.reject(new Error("Nie udało się pobrać modeli.")))
        .then(data => {
          if (Array.isArray(data.models) && data.models.length) {
            setModels(data.models);
            setModel(data.models.find((m: Model) => m.id === "google/gemma-4-26b-a4b-it:free")?.id || data.models[0].id);
          }
        })
        .catch(() => setModels([{ id: "google/gemma-4-26b-a4b-it:free", name: "💬 Gemma 4 26B — codzienny czat i analiza obrazów" }]));
    };
    loadModels();
    try {
      const savedFavorites = localStorage.getItem("pszemek8-ai-favorites");
      if (savedFavorites) setFavoriteModels(JSON.parse(savedFavorites));
      const saved = localStorage.getItem("pszemek8-ai-chats");
      if (saved) {
        const parsed = JSON.parse(saved) as Chat[];
        if (Array.isArray(parsed)) {
          setChats(parsed);
          if (parsed[0]) setActiveId(parsed[0].id);
        }
      }
    } catch { /* ignore invalid local history */ }
    return () => {};
  }, []);

  useEffect(() => {
    if (chats.length) localStorage.setItem("pszemek8-ai-chats", JSON.stringify(chats));
    else localStorage.removeItem("pszemek8-ai-chats");
  }, [chats]);

  useEffect(() => { localStorage.setItem("pszemek8-ai-favorites", JSON.stringify(favoriteModels)); }, [favoriteModels]);

  function toggleFavorite() {
    setFavoriteModels(prev => prev.includes(model) ? prev.filter(id => id !== model) : [...prev, model]);
  }

  function deleteChat(id: string) {
    if (!window.confirm("Usunąć tę rozmowę? Tej operacji nie można cofnąć.")) return;
    const remaining = chats.filter(chat => chat.id !== id);
    setChats(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id || "");
  }

  function exportChat(chat: Chat) {
    const content = chat.messages.map(message => `${message.role === "user" ? "Ty" : "Pszemek8 AI"}:\n${message.content}`).join("\n\n");
    const blob = new Blob([`# ${chat.title}\n\n${content}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${chat.title.replace(/[^a-z0-9ąćęłńóśźż_-]/gi, "_") || "rozmowa"}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function newChat() {
    const chat: Chat = { id: crypto.randomUUID(), title: "Nowa rozmowa", messages: [], updatedAt: Date.now() };
    setChats(prev => [chat, ...prev]);
    setActiveId(chat.id);
    setInput("");
    setError("");
  }

  async function sendMessage(text = input) {
    const content = text.trim();
    if (!content || loading) return;
    let chat = activeChat;
    if (!chat) {
      chat = { id: crypto.randomUUID(), title: content.slice(0, 30), messages: [], updatedAt: Date.now() };
      setChats(prev => [chat!, ...prev]);
      setActiveId(chat.id);
    }
    const isNanoBanana = model === "google/gemini-nano-banana-3";
    const nextMessages: Message[] = [...chat.messages, { role: "user", content }, { role: "assistant", content: "", images: [] }];
    setChats(prev => prev.map(item => item.id === chat!.id ? { ...item, title: item.messages.length ? item.title : content.slice(0, 30), messages: nextMessages, updatedAt: Date.now() } : item));
    setInput("");
    setError("");
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ model, temperature, messages: nextMessages.slice(0, -1).map(({ role, content }) => ({ role, content })) })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Wystąpił błąd podczas łączenia z modelem.");
      }

      if (isNanoBanana) {
        const data = await response.json();
        const generated = data.choices?.[0]?.message;
        const imageUrls = (generated?.images || [])
          .map((item: { image_url?: { url?: string } }) => item.image_url?.url)
          .filter((url: unknown): url is string => typeof url === "string" && url.startsWith("data:image/"));
        const textAnswer = typeof generated?.content === "string" ? generated.content : "";
        if (!imageUrls.length) {
          throw new Error("Nano Banana nie zwrócił obrazka. Model mógł chwilowo nie zadziałać — spróbuj ponownie.");
        }
        setChats(prev => prev.map(item => item.id === chat!.id ? {
          ...item,
          messages: [...nextMessages.slice(0, -1), { role: "assistant", content: textAnswer || "Gotowe! Oto wygenerowany obraz 🍌", images: imageUrls }],
          updatedAt: Date.now()
        } : item));
        return;
      }

      if (!response.body) throw new Error("Brak strumienia odpowiedzi.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      const append = (chunk: string) => {
        buffer += chunk;
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const event of events) {
          for (const line of event.split("\n")) {
            if (!line.startsWith("data: ")) continue;
            const value = line.slice(6).trim();
            if (value === "[DONE]") continue;
            try {
              const parsed = JSON.parse(value);
              answer += parsed.choices?.[0]?.delta?.content || "";
            } catch { /* ignore partial event */ }
          }
        }
        setChats(prev => prev.map(item => item.id === chat!.id ? {
          ...item, messages: [...nextMessages.slice(0, -1), { role: "assistant", content: answer }], updatedAt: Date.now()
        } : item));
      };
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        append(decoder.decode(value, { stream: true }));
      }
      append(decoder.decode());
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") setError(err.message);
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }

  function handleSubmit(event: FormEvent) { event.preventDefault(); void sendMessage(); }
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void sendMessage(); }
  }
  function stopGeneration() { abortRef.current?.abort(); setLoading(false); }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">🐱</div><div><div className="brand-name">Pszemek8 AI</div><div className="brand-sub">YOUR PERSONAL AI HUB</div></div></div>
        <button className="new-chat" onClick={newChat}><Plus size={17}/><span>Nowa rozmowa</span></button>
        <div className="side-label">Twoje rozmowy</div>
        <div className="chat-list">
          {chats.map(chat => <div key={chat.id} className={`chat-item-wrap ${chat.id === activeId ? "active" : ""}`}><button className="chat-item" onClick={() => { setActiveId(chat.id); setError(""); }}><MessageSquare size={13} style={{display:"inline",marginRight:8,verticalAlign:"-2px"}}/>{chat.title}</button><button className="icon-btn chat-action" title="Eksportuj rozmowę" onClick={() => exportChat(chat)}><Download size={13}/></button><button className="icon-btn chat-action delete-action" title="Usuń rozmowę" onClick={() => deleteChat(chat.id)}><Trash2 size={13}/></button></div>)}
          {!chats.length && <div style={{color:"#625c73",fontSize:12,padding:"8px 9px"}}>Tutaj pojawią się zapisane czaty.</div>}
        </div>
        <div className="sidebar-bottom">✨ Wiele modeli. Jedno miejsce.<br/>Powered by OpenRouter</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="top-title">AI Workspace <span style={{color:"#756c8c",fontWeight:400}}> / Chat</span></div>
          <a href="/images" className="icon-btn" style={{padding:"8px 11px",width:"auto",whiteSpace:"nowrap",textDecoration:"none"}}>🎨 Obrazy</a>
          <select className="model-select" value={model} onChange={e => setModel(e.target.value)} aria-label="Wybierz model AI">
            {models.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            {!models.length && <option value={model}>{model}</option>}
          </select>
          <button className={`icon-btn favorite-toggle ${favoriteModels.includes(model) ? "selected" : ""}`} onClick={toggleFavorite} title={favoriteModels.includes(model) ? "Usuń z ulubionych" : "Dodaj do ulubionych"}><Star size={17} fill={favoriteModels.includes(model) ? "currentColor" : "none"}/></button>
          <div className="status"><span className="status-dot"/> OpenRouter</div>
        </header>

        <section className="content">
          <div className="messages">
            {!messages.length ? (
              <div className="welcome">
                <div className="welcome-icon"><Sparkles size={27}/></div>
                <h1>Hej! Co dziś <span className="gradient-text">tworzymy?</span></h1>
                <p>Witaj w Pszemek8 AI — wybierz model u góry i zacznij rozmowę. Wybierz spośród wielu modeli AI dostępnych przez OpenRouter.</p>
                <div className="suggestions">{starterPrompts.map(prompt => <button key={prompt} className="suggestion" onClick={() => void sendMessage(prompt)}>{prompt} <span style={{color:"#a78bfa"}}>↗</span></button>)}</div>
              </div>
            ) : messages.map((message, index) => (
              <div className={`message ${message.role === "user" ? "user" : ""}`} key={index}>
                <div className="avatar">{message.role === "user" ? <User size={16}/> : <Bot size={17}/>}</div>
                <div className="bubble">
                  {message.content || (loading && index === messages.length - 1 ? "Piszę..." : "")}
                  {message.images?.map((src, imageIndex) => <img key={imageIndex} src={src} alt="Obraz wygenerowany przez Nano Banana" style={{display:"block",maxWidth:"100%",height:"auto",borderRadius:14,marginTop:12}} />)}
                </div>
              </div>
            ))}
          </div>

          <div className="chat-footer">
            {error && <div className="error">{error}</div>}
            <form className="composer-wrap" onSubmit={handleSubmit}>
              <textarea className="composer" placeholder="Napisz wiadomość... (Enter, aby wysłać)" value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKeyDown} />
              <div className="composer-footer">
                <div className="hint">Shift + Enter — nowa linia</div>
                <button className="send-btn" type={loading ? "button" : "submit"} onClick={loading ? stopGeneration : undefined} disabled={!loading && !input.trim()}>{loading ? <><Square size={13}/> Stop</> : <><Send size={14}/> Wyślij</>}</button>
              </div>
            </form>
            <div className="settings-row"><button onClick={() => setShowSettings(!showSettings)} style={{display:"flex",alignItems:"center",gap:6,border:0,background:"none",color:"inherit",padding:0}}><SlidersHorizontal size={13}/> Ustawienia modelu</button><span>•</span><span>{model}</span></div>
            {showSettings && <div className="settings-row" style={{marginTop:13}}>Temperatura: {temperature.toFixed(1)} <input type="range" min="0" max="1.5" step="0.1" value={temperature} onChange={e => setTemperature(Number(e.target.value))}/><span>Wyższa = bardziej kreatywne odpowiedzi</span></div>}
            <div className="settings-row" style={{justifyContent:"space-between"}}><span>🐾 Kontekst rozmowy jest zachowywany w obrębie tego czatu.</span>{activeChat && <button className="text-action" onClick={() => exportChat(activeChat)}><Download size={13}/> Eksportuj czat</button>}</div>
          </div>
        </section>
      </main>
    </div>
  );
}