# Nidu OS

Il gestionale interno di Nidu Srl: dashboard, calendario, CRM immobili e partner, esperienze, marketing, amministrazione, obiettivi.

- **App**: file statici pubblicati con GitHub Pages (nessun server da gestire).
- **Dati**: Supabase (database con sincronizzazione in tempo reale + archivio privato per i documenti).
- **Accesso**: un'unica utenza di Nidu (email e password); dentro l'app si sceglie Teo o Gimmi.

## Struttura

| Percorso | Cosa contiene |
|---|---|
| `index.src.html` | pagina e stili di base (`python3 build.py` genera `index.html` con il logo) |
| `js/platform.js` | collegamento a Supabase con la stessa interfaccia del database di Claude |
| `js/nidu-config.js` | indirizzo e chiave pubblica di Supabase |
| `js/*.js` | app: dati e sincronizzazione (`store`), regole (`domain`), viste, pannelli, eventi |
| `styles/` | design system (`premium.css`) e parti solo web (`web.css`) |
| `supabase/setup.sql` | preparazione del database (da eseguire una volta) |
| `manifest.webmanifest`, `sw.js`, `icons/` | installazione come app su telefono e computer |
| `.github/workflows/pages.yml` | pubblicazione automatica a ogni modifica |

## Messa online (una volta)

1. **Supabase** → New project (regione: Frankfurt), poi SQL Editor → incolla `supabase/setup.sql` (sostituisci l'email) → Run.
2. **Supabase** → Authentication → Users → Add user: l'email di Nidu e una password.
3. **Supabase** → Project Settings → API: copia *Project URL* e chiave *anon public* in `js/nidu-config.js`.
4. **Supabase** → Authentication → URL Configuration: *Site URL* = indirizzo dell'app su GitHub Pages.
5. **GitHub** → Settings → Pages → Source: *GitHub Actions*. Ogni modifica su `main` pubblica l'app.
6. Apri l'app, accedi e carica il file di backup `NiduOS-dati-….json`.

## Sviluppo

```
python3 build.py                       # rigenera index.html
python3 -m http.server 8000            # prova in locale su http://localhost:8000
```

La chiave *anon* è pubblica per natura: i dati sono protetti dalle regole del database (solo l'email in `members` può leggere e scrivere). La chiave *service_role* non va mai nel codice.
