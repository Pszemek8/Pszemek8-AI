"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, signOut, type ConfirmationResult, type User } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};
const configured = Object.values(config).every(Boolean);
const app = configured ? (getApps()[0] || initializeApp(config)) : null;
const auth = app ? getAuth(app) : null;

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const recaptcha = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!auth) { setChecking(false); return; }
    return onAuthStateChanged(auth, next => { setUser(next); setChecking(false); });
  }, []);

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    if (!auth) return;
    setBusy(true); setError("");
    try {
      if (!recaptcha.current) recaptcha.current = new RecaptchaVerifier(auth, "phone-recaptcha", { size: "invisible" });
      const result = await signInWithPhoneNumber(auth, phone.trim(), recaptcha.current);
      setConfirmation(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Nie udało się wysłać SMS-a.");
      recaptcha.current?.clear(); recaptcha.current = null;
    } finally { setBusy(false); }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    if (!confirmation) return;
    setBusy(true); setError("");
    try { await confirmation.confirm(code.trim()); }
    catch { setError("Nieprawidłowy kod lub kod wygasł. Spróbuj ponownie."); }
    finally { setBusy(false); }
  }

  if (checking) return <div className="auth-screen"><div className="auth-card">Sprawdzanie logowania…</div></div>;
  if (user) return <>{children}<button className="logout-btn" onClick={() => auth && signOut(auth)}>Wyloguj</button></>;
  return <div className="auth-screen"><div className="auth-card">
    <div className="auth-logo">🐱</div><h1>Pszemek8 AI</h1><p>Zaloguj się, aby korzystać ze swojego AI Hubu.</p>
    {!configured ? <div className="auth-error">Firebase nie jest jeszcze skonfigurowany. Dodaj zmienne NEXT_PUBLIC_FIREBASE_* w Vercel zgodnie z instrukcją w README.</div> :
      !confirmation ? <form onSubmit={sendCode}>
        <label htmlFor="phone-number">Numer telefonu</label>
        <input id="phone-number" type="tel" autoComplete="tel" placeholder="+48 123 456 789" value={phone} onChange={e => setPhone(e.target.value)} required />
        <button className="auth-submit" disabled={busy || !phone.trim()}>{busy ? "Wysyłanie…" : "Wyślij kod SMS"}</button>
      </form> : <form onSubmit={verifyCode}>
        <label htmlFor="sms-code">Kod z SMS-a</label>
        <input id="sms-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required />
        <button className="auth-submit" disabled={busy || code.length !== 6}>{busy ? "Sprawdzanie…" : "Potwierdź kod"}</button>
        <button type="button" className="auth-back" onClick={() => { setConfirmation(null); setCode(""); }}>Zmień numer</button>
      </form>}
    {error && <div className="auth-error">{error}</div>}
    <div id="phone-recaptcha" />
    <small>Wpisuj tylko własny numer lub numer użyty za zgodą rodzica/opiekuna. Nie udostępniaj nikomu kodu SMS.</small>
  </div></div>;
}
