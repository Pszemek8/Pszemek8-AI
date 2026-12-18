# Pszemek8 AI

Prywatny AI Hub z modelami dostępnymi przez Groq. Aplikacja jest zbudowana w Next.js, React i Tailwind CSS.

## Funkcje

- Logowanie kodem jednorazowym (OTP) wysyłanym na e-mail przez Supabase Auth.
- Endpointy czatu i listy modeli wymagają ważnej sesji użytkownika.
- Wybór dostępnych modeli z API Groq.
- Czat z odpowiedziami przesyłanymi na żywo (streaming).
- Wiele rozmów i historia zapisywana lokalnie w przeglądarce.
- Ustawienie temperatury modelu.
- Responsywny, ciemny interfejs z fioletowymi akcentami.

## Konfiguracja logowania e-mail

1. Utwórz projekt w [Supabase](https://supabase.com/dashboard).
2. W projekcie skopiuj Project URL oraz nowy klucz **Publishable** (zaczyna się od `sb_publishable_`).
3. W Supabase → Authentication → Providers upewnij się, że Email jest włączony.
4. Jeśli projekt pozwala edytować szablony e-mail, ustaw szablon logowania tak, aby zawierał kod OTP: `{{ .Token }}`. W nowych projektach Free edycja domyślnego szablonu może być niedostępna bez własnego SMTP.
5. W Authentication → URL Configuration ustaw adres strony w Site URL i dodaj domenę Vercel do Redirect URLs, jeśli będzie potrzebna.
6. W Vercel → Settings → Environment Variables dodaj:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GROQ_API_KEY` (jak dotychczas).
7. Zrób Redeploy.

### Ważne o darmowej wysyłce e-mail

Supabase Free kosztuje 0 zł, ale jego wbudowana wysyłka e-maili ma ważne ograniczenia: wiadomości można wysyłać wyłącznie na adresy członków zespołu projektu i limit wynosi obecnie 2 wiadomości na godzinę. Do wysyłania kodów na dowolne adresy potrzebny jest własny SMTP lub Send Email Hook. Sam adres Proton Mail może odbierać kody, ale nie jest automatycznie serwerem SMTP dla Supabase. Dlatego kod logowania jest przygotowany, lecz wysyłka do zwykłego użytkownika nie zadziała bez dodatkowej konfiguracji dostawcy poczty. Sprawdź aktualne limity przed uruchomieniem publicznym. Nie dodawaj haseł SMTP ani kluczy prywatnych do GitHuba — jeśli skonfigurujesz SMTP, wpisz jego dane wyłącznie w panelu Supabase.

## Uruchomienie lokalne

1. Zainstaluj Node.js 20 lub nowszy.
2. Sklonuj repozytorium i uruchom `npm install`.
3. Skopiuj `.env.example` do `.env.local` i uzupełnij wartości.
4. Uruchom `npm run dev` i otwórz http://localhost:3000.

## Wdrożenie na Vercel

Zaimportuj repozytorium w Vercel i dodaj wymagane zmienne środowiskowe. Po ich zmianie wykonaj Redeploy.

**Bezpieczeństwo:** klucz Groq pozostaje po stronie serwera. Klucz Publishable Supabase jest przeznaczony do użycia w przeglądarce; nigdy nie umieszczaj klucza Secret ani sekretów SMTP w kodzie. Historia czatów nadal jest przechowywana lokalnie w przeglądarce i nie synchronizuje się między urządzeniami.
