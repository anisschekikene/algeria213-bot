# Privacy Policy - Algeria_213 National News Wire (`algeria213-bot`)

Effective Date: November 28, 2026

This Privacy Policy explains what information `algeria213-bot` accesses and stores when installed on a Reddit community.

## 1. Information We Access

- **Reddit Session Context:** When a user opens the app, the server reads the current subreddit name, post ID, and signed-in Reddit username (`reddit.getCurrentUsername()`) strictly to verify whether the user is a moderator of the subreddit (`reddit.getModerators()`) before granting access to moderator-only settings.
- **Public News Feeds:** The app performs read-only `GET` requests to publicly accessible news feeds on `www.aps.dz`, `allafrica.com`, `www.elkhabar.com`, `www.echoroukonline.com`, `www.tsa-algerie.com`, and `www.lesoirdalgerie.com`.

## 2. Information We Store

All persistent data is stored inside Reddit's Devvit Redis storage scoped to the subreddit installation:

- Cached public news articles (title, article URL, publisher name, language, inferred category, publish timestamp, and short text excerpt).
- Feed sync timestamps and per-source fetch status (success/error state and item counts).
- Moderator settings (enabled sources, blocked filter keywords, auto-digest configuration, and IDs/URLs of roundup posts created by the bot).

## 3. What We Do Not Collect or Share

- The app does **not** store individual user reading activity, search queries, IP addresses, emails, or personal profiles.
- The app does **not** send any Reddit user data, usernames, or credentials to any external server or third-party analytics service.
- No data is sold or shared with third parties.

## 4. Data Retention

Cached news items rotate automatically (10-day retention window, capped at 150 items). Uninstalling the app from a subreddit stops all scheduled syncs and removes active app access.

## 5. Contact

For privacy questions regarding this app on `r/Algeria_213`, please contact the `r/Algeria_213` moderation team via Reddit Modmail.
