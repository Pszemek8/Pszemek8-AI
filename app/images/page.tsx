"use client";

import { useEffect, useState } from "react";

type Model = { id: string; name?: string };

export default function ImageGeneratorPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState("");
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(true);

  async function loadModels() {
    setChecking(true);
    setError("");
    try {
      const response = await fetch("/api/image-models", { cache: "no-store" });
      const data = await response.json();
      const list = Array.isArray(data.models) ? data.models : [];
      setModels(list);
      setModel(list[0]?.id || "");
    } catch {
      setModels([]);
      setError("Nie udało się sprawdzić dostępności darmowych modeli.");
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => { void loadModels(); }, []);

  async function generate() {
    if (!prompt.trim() || !model || busy) return;
    setBusy(true);
    setError("");
    setImage("");
    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Generowanie nie powiodło się.");
      setImage(data.image);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Wystąpił błąd.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{minHeight:"100vh",padding:"28px 18px",background:"var(--background, #100d18)",color:"var(--foreground, #f5f0ff)"}}>
      <div style={{maxWidth:820,margin:"0 auto"}}>
        <a href="/" style={{color:"#c4b5fd",textDecoration:"none"}}>← Wróć do czatu</a>
        <div style={{textAlign:"center",padding:"38px 0 24px"}}>
          <div style={{fontSize:42}}>🎨</div>
          <h1 style={{fontSize:34,margin:"10px 0"}}>Generator obrazów</h1>
          <p style={{opacity:.75,lineHeight:1.6}}>Tylko modele z potwierdzoną ceną 0. Jeśli nie ma darmowego modelu, generowanie pozostaje wyłączone.</p>
        </div>

        {checking ? <p style={{textAlign:"center",opacity:.8}}>Sprawdzam ceny modeli w OpenRouterze…</p> :
          models.length ? (
            <section style={{padding:22,borderRadius:18,background:"rgba(167,139,250,.10)",border:"1px solid rgba(167,139,250,.25)"}}>
              <label htmlFor="image-model" style={{display:"block",marginBottom:8}}>Darmowy model</label>
              <select id="image-model" value={model} onChange={e=>setModel(e.target.value)} style={{width:"100%",padding:12,borderRadius:10,marginBottom:16}}>
                {models.map(m=><option key={m.id} value={m.id}>{m.name || m.id}</option>)}
              </select>
              <label htmlFor="image-prompt" style={{display:"block",marginBottom:8}}>Co mam narysować?</label>
              <textarea id="image-prompt" value={prompt} onChange={e=>setPrompt(e.target.value)} maxLength={3000} placeholder="Np. fioletowy kot astronauta w kosmosie…" style={{width:"100%",minHeight:130,padding:14,borderRadius:12,resize:"vertical",font:"inherit"}}/>
              <button onClick={()=>void generate()} disabled={busy || !prompt.trim()} style={{marginTop:14,padding:"12px 20px",border:0,borderRadius:12,background:"#a78bfa",color:"#211633",fontWeight:700,cursor:"pointer",opacity: busy || !prompt.trim() ? 0.5 : 1}}>
                {busy ? "Tworzę obraz…" : "✨ Generuj obraz"}
              </button>
            </section>
          ) : (
            <section style={{padding:24,borderRadius:18,textAlign:"center",background:"rgba(167,139,250,.10)",border:"1px solid rgba(167,139,250,.25)"}}>
              <h2>Na razie brak potwierdzonych darmowych modeli 😿</h2>
              <p style={{lineHeight:1.6,opacity:.8}}>Nie znaleźliśmy modelu, którego wszystkie opłaty za generowanie wynoszą dokładnie 0. Nie pokażemy płatnych modeli i nie uruchomimy płatnego żądania.</p>
              <button onClick={()=>void loadModels()} style={{padding:"10px 16px",border:0,borderRadius:10,background:"#a78bfa",fontWeight:700,cursor:"pointer"}}>Sprawdź ponownie</button>
            </section>
          )}

        {error && <p role="alert" style={{marginTop:18,padding:14,borderRadius:10,background:"rgba(248,113,113,.12)",color:"#fca5a5"}}>{error}</p>}
        {image && <img src={image} alt="Wygenerowany obraz" style={{display:"block",width:"100%",height:"auto",marginTop:24,borderRadius:18}}/>}
        <p style={{textAlign:"center",fontSize:12,opacity:.55,marginTop:28}}>Ceny są sprawdzane ponownie przed każdym generowaniem.</p>
      </div>
    </main>
  );
}
