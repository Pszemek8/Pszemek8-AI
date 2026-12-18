"use client";

import { useEffect, useState, type FormEvent } from "react";
import { supabase, supabaseConfigured } from "./supabase";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [linkSent, setLinkSent] = useState(false);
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

  async function sendMagicLink(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const normalizedEmail = email.trim().toLowerCase();
    const redirectTo = window.location.origin;
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: normalizedEmail,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: redirectTo
      }
    });
    if (sendError) {
      setError(sendError.message);
    } else {
      setEmail(normalizedEmail);
      setLinkSent(true);
      setNotice("Wysłaliśmy link logowania. Otwórz wiadomość i kliknij link, aby zalogować się do Pszemek8 AI.");
    }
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
    <p>Zaloguj się bezpiecznym linkiem wysłanym na e-mail.</p>
    {!supabaseConfigured ? <div className="auth-error">Dodaj NEXT_PUBLIC_SUPABASE_URL oraz NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY w ustawieniach Vercel.</div> : !linkSent ? <form onSubmit={sendMagicLink}>
      <label htmlFor="login-email">Adres e-mail</label>
      <input id="login-email" type="email" autoComplete="email" placeholder="twoj@email.com" value={email} onChange={e => setEmail(e.target.value)} required />
      <button className="auth-submit" disabled={busy || !email.trim()}>{busy ? "Wysyłanie…" : "Wyślij link logowania"}</button>
    </form> : <div className="auth-notice">
      <strong>Sprawdź swoją pocztę 📩</strong>
      <p>Wysłaliśmy link na <strong>{email}</strong>. Kliknij go w tej samej przeglądarce, aby się zalogować.</p>
      <button type="button" className="auth-back" onClick={() => { setLinkSent(false); setNotice(""); }}>Użyj innego adresu e-mail</button>
    </div>}
    {error && <div className="auth-error">{error}</div>}
    {notice && !linkSent && <div className="auth-notice">{notice}</div>}
    <small>Nie udostępniaj nikomu linku logowania. Historia rozmów jest obecnie zapisywana lokalnie w tej przeglądarce.</small>
  </div></div>;
}
