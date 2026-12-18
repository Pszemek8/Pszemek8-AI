# Pszemek8 AI

Prywatny AI Hub z modelami dostępnymi przez Groq. Aplikacja jest zbudowana w Next.js, React i Tailwind CSS.

## Funkcje

- Wybór dostępnych modeli z API Groq.
- Czat z odpowiedziami przesyłanymi na żywo (streaming).
- Wiele rozmów i historia zapisywana lokalnie w przeglądarce.
- Ustawienie temperatury modelu.
- Responsywny, ciemny interfejs z fioletowymi akcentami.

## Uruchomienie lokalne

1. Zainstaluj Node.js 20 lub nowszy.
2. Sklonuj repozytorium i uruchom `npm install`.
3. Skopiuj `.env.example` do `.env.local`.
4. Wstaw swój klucz Groq do `GROQ_API_KEY` w `.env.local`.
5. Uruchom `npm run dev` i otwórz http://localhost:3000.

## Wdrożenie na Vercel

Zaimportuj repozytorium w Vercel i dodaj zmienną środowiskową `GROQ_API_KEY` w ustawieniach projektu. Opcjonalnie dodaj `NEXT_PUBLIC_SITE_URL` z adresem wdrożonej strony.

**Ważne:** nigdy nie umieszczaj klucza API w kodzie frontendu ani w repozytorium. Klucz jest używany wyłącznie przez serwerowe endpointy.


## Logowanie kodem SMS (Firebase)

1. Utwórz projekt w [Firebase Console](https://console.firebase.google.com/) i dodaj aplikację Web.
2. W Authentication → Sign-in method włącz **Phone**.
3. W Authentication → Settings → Authorized domains dodaj domenę wdrożenia Vercel.
4. W Vercel → Settings → Environment Variables dodaj wartości z konfiguracji aplikacji Web:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
5. Zrób Redeploy.

Firebase używa reCAPTCHA do ochrony wysyłania SMS-ów. SMS-y mogą podlegać limitom lub opłatom Firebase. Do testów możesz dodać testowe numery telefonu i kody w ustawieniach Phone provider. Nie publikuj kodów w repozytorium.
