# Algeria213-Bot (r/Algeria_213 National News Wire)

Interactive Devvit Web news aggregator and optional daily roundup bot for `r/Algeria_213`, featuring Algeria news in English (primary), Arabic, and French via the documented NewsData.io API.

## Features

- Inline subreddit feed view (`splash.html`) displaying top English headlines and live sync status.
- Expanded news wire (`game.html`) with language tabs (`English`, `Arabic` RTL, `French`, `All`), topic filters, and search.
- Moderator control panel to toggle language feeds, block unwanted keywords or outlet names, trigger manual syncs, and configure or publish daily news roundups.
- Scheduled background sync every 30 minutes and optional daily auto-digest post at 19:00 UTC (20:00 Algeria time).

## Fetch Domains

This app only performs read-only `GET` requests to a single documented public developer API:

- `newsdata.io`: Fetches structured Algeria (`country=dz`) news JSON via `https://newsdata.io/api/1/latest` in English, Arabic, and French using a developer-configured API key stored in Devvit global app secrets (`newsdataApiKey`).

No Reddit user data or credentials are sent to any external domain.

## Setup

1. Create a free API key at `https://newsdata.io`.
2. Store the key securely in Devvit secrets:
   ```powershell
   npx devvit settings set newsdataApiKey
   ```
3. Run `npm run deploy` (`devvit upload`) and wait for `newsdata.io` domain approval in Developer Settings.

## Commands

- `npm run dev`: Starts `devvit playtest` targeting `r/Algeria_213_TEST`.
- `npm test`: Runs TypeScript typechecking, ESLint, Vitest unit tests, and Vite production build.
- `npm run deploy`: Runs checks and uploads a new version (`devvit upload`).
- `npm run launch`: Deploys and submits the app for Reddit review (`devvit publish`).

## Policies

- [Terms and Conditions](./TERMS.md)
- [Privacy Policy](./PRIVACY.md)
