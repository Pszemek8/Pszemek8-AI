# Pszemek8 AI

Prywatny AI Hub z wieloma modelami dostępnymi przez OpenRouter. Aplikacja jest zbudowana w Next.js, React i Tailwind CSS.

## Funkcje

- Wybór modeli z aktualnej listy OpenRouter.
- Czat z odpowiedziami przesyłanymi na żywo (streaming).
- Wiele rozmów i historia zapisywana lokalnie w przeglądarce.
- Ustawienie temperatury modelu.
- Responsywny, ciemny interfejs z fioletowymi akcentami.

## Uruchomienie lokalne

1. Zainstaluj Node.js 20 lub nowszy.
2. Sklonuj repozytorium i uruchom `npm install`.
3. Skopiuj `.env.example` do `.env.local`.
4. Wstaw swój klucz OpenRouter do `OPENROUTER_API_KEY` w `.env.local`.
5. Uruchom `npm run dev` i otwórz http://localhost:3000.

## Wdrożenie na Vercel

Zaimportuj repozytorium w Vercel i dodaj zmienną środowiskową `OPENROUTER_API_KEY` w ustawieniach projektu. Opcjonalnie dodaj `NEXT_PUBLIC_SITE_URL` z adresem wdrożonej strony.

**Ważne:** nigdy nie umieszczaj klucza API w kodzie frontendu ani w repozytorium. Klucz jest używany wyłącznie przez serwerowy endpoint `/api/chat`.
