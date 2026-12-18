"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase, supabaseConfigured } from "./supabase";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data }) => {
      if (alive) {
        setUserEmail(data.session?.user.email ?? null);
        setChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
      setChecking(false);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const normalizedEmail = email.trim().toLowerCase();
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: { shouldCreateUser: true }
    });
    if (sendError) setError(sendError.message);
    else {
      setEmail(normalizedEmail);
      setCodeSent(true);
      setNotice("Wysłaliśmy kod. Sprawdź skrzynkę odbiorczą i folder spam.");
    }
    setBusy(false);
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: "email"
    });
    if (verifyError) setError("Kod jest nieprawidłowy lub wygasł. Spróbuj ponownie.");
    setBusy(false);
  }

  async function logout() {
    await supabase.auth.signOut();
  }

  if (checking) return <div className="auth-screen"><div className="auth-card">Sprawdzanie logowania…</div></div>;
  if (userEmail) return <>{children}<button className="logout-btn" onClick={logout}>Wyloguj ({userEmail})</button></>;

  return <div className="auth-screen"><div className="auth-card">
    <div className="auth-logo">🐱</div>
    <h1>Pszemek8 AI</h1>
    <p>Zaloguj się kodem wysłanym na e-mail.</p>
    {!supabaseConfigured ? <div className="auth-error">Dodaj NEXT_PUBLIC_SUPABASE_URL i NEXT_PUBLIC_SUPABASE_ANON_KEY w ustawieniach Vercel, aby uruchomić logowanie.</div> : !codeSent ? <form onSubmit={sendCode}>
      <label htmlFor="login-email">Adres e-mail</label>
      <input id="login-email" type="email" autoComplete="email" placeholder="twoj@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
      <button className="auth-submit" disabled={busy || !email.trim()}>{busy ? "Wysyłanie…" : "Wyślij kod"}</button>
    </form> : <form onSubmit={verifyCode}>
      <label htmlFor="email-code">Kod z wiadomości e-mail</label>
      <input id="email-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="Wpisz kod" value={code} onChange={e => setCode(e.target.value.replace(/\s/g, ""))} required />
      <button className="auth-submit" disabled={busy || code.trim().length < 6}>{busy ? "Sprawdzanie…" : "Zaloguj się"}</button>
      <button type="button" className="auth-back" onClick={() => { setCodeSent(false); setCode(""); setNotice(""); }}>Zmień adres e-mail</button>
    </form>}
    {error && <div className="auth-error">{error}</div>}
    {notice && <div className="auth-notice">{notice}</div>}
    <small>Nie udostępniaj nikomu kodu logowania. Historia rozmów jest obecnie zapisywana lokalnie w tej przeglądarce.</small>
  </div></div>;
}