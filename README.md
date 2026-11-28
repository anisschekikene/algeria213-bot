# Algeria213-Bot (r/Algeria_213 National News Wire)

Interactive Devvit Web news aggregator and optional daily roundup bot for `r/Algeria_213`, featuring verified local Algerian news wires in English (primary), Arabic, French, and Tamazight.

## Features

- Inline subreddit feed view (`splash.html`) displaying top English headlines and live sync status.
- Expanded news wire (`game.html`) with language tabs (`English`, `Arabic` RTL, `French`, `Tamazight`, `All`), topic filters, and search.
- Moderator control panel to toggle individual outlets, manage blocked keywords, trigger manual syncs, and configure or publish daily news roundups.
- Scheduled background sync every 30 minutes and optional daily auto-digest post at 19:00 UTC (20:00 Algeria time).

## Fetch Domains

This app only performs read-only `GET` requests to fetch public news headlines and RSS/XML feeds from established Algerian and regional news wires:

- `www.aps.dz`: Fetches public national news headlines from Algeria Press Service (`https://www.aps.dz/en` in English and `https://www.aps.dz/tamazight-tal` in Tamazight), Algeria's official news agency.
- `allafrica.com`: Fetches the public Algeria English news RSS feed (`https://allafrica.com/tools/headlines/rdf/algeria/headlines.rdf`), filtered to Algeria-related reporting.
- `www.elkhabar.com`: Fetches the public Arabic RSS feed (`https://www.elkhabar.com/feed/`) from El Khabar, a national Algerian daily newspaper.
- `www.echoroukonline.com`: Fetches the public Arabic RSS feed (`https://www.echoroukonline.com/feed/`) from Echorouk Online.
- `www.tsa-algerie.com`: Fetches the public French RSS feed (`https://www.tsa-algerie.com/feed/`) from TSA (Tout sur l'Algérie).
- `www.lesoirdalgerie.com`: Fetches the public French RSS feed (`https://www.lesoirdalgerie.com/feed/`) from Le Soir d'Algérie.

No user data or Reddit credentials are sent to any external domain.

## Commands

- `npm run dev`: Starts `devvit playtest` for live development in your test subreddit.
- `npm test`: Runs TypeScript typechecking, ESLint, Vitest unit tests, and Vite production build.
- `npm run deploy`: Runs checks and uploads a new version (`devvit upload`).
- `npm run launch`: Deploys and submits the app for Reddit review (`devvit publish`).

## Policies

- [Terms and Conditions](./TERMS.md)
- [Privacy Policy](./PRIVACY.md)
