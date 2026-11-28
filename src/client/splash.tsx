import './index.css';

import { navigateTo, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NEWS_SOURCES, type NewsHubState } from '../shared/news';
import {
  AlgeriaCrescentBadge,
  AlgeriaFlagBar,
} from './components/AlgeriaEmblem';
import { CATEGORY_LABELS, formatRelativeTime } from './utils';
import { trpc } from './trpc';

export const Splash = () => {
  const [hub, setHub] = useState<NewsHubState | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await trpc.news.getHubState.query();
        if (active) {
          setHub(data);
        }
      } catch {
        if (active) {
          setError(true);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleRetrySync = async () => {
    if (syncing) return;
    setSyncing(true);
    setError(false);
    try {
      const updated = await trpc.news.refreshIfStale.mutate();
      setHub(updated);
    } catch {
      setError(true);
    } finally {
      setSyncing(false);
    }
  };

  const articles = hub?.articles ?? [];
  const englishArticles = articles.filter((item) => item.language === 'en');
  const featured = (
    englishArticles.length > 0 ? englishArticles : articles
  ).slice(0, 4);

  const firstError = hub
    ? Object.values(hub.statuses).find((s) => !s.ok && s.errorMessage)
        ?.errorMessage
    : undefined;

  const counts = {
    en: englishArticles.length,
    ar: articles.filter((item) => item.language === 'ar').length,
    fr: articles.filter((item) => item.language === 'fr').length,
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F7F9F8] text-[#111814] dark:bg-[#0B120E] dark:text-[#ECF2EE]">
      <div>
        <AlgeriaFlagBar />

        <header className="border-b border-[#DCE6DF] bg-white px-4 py-3 dark:border-[#1E2E24] dark:bg-[#111B15]">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlgeriaCrescentBadge size={30} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold tracking-tight text-[#006233] dark:text-[#4CD489] sm:text-base">
                    r/Algeria_213 News Wire
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EE] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#006233] dark:bg-[#143322] dark:text-[#68E39E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D21034]" />
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-[#55665C] dark:text-[#90A698]">
                  Verified local Algerian wires: EN / AR / FR
                </p>
              </div>
            </div>

            {hub?.lastSyncAt ? (
              <span className="shrink-0 text-[11px] text-[#55665C] dark:text-[#90A698]">
                Synced {formatRelativeTime(hub.lastSyncAt)}
              </span>
            ) : null}
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4 py-3">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-14 animate-pulse rounded-lg border border-[#DCE6DF] bg-white dark:border-[#1E2E24] dark:bg-[#111B15]"
                />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#F2C6CE] bg-white p-4 text-center text-xs text-[#9E0E29] dark:border-[#4A1C25] dark:bg-[#1A1013] dark:text-[#F48FA0]">
              Unable to reach news cache right now. Open the full wire to retry.
            </div>
          ) : featured.length === 0 ? (
            <div className="space-y-2.5 rounded-lg border border-[#DCE6DF] bg-white p-3.5 dark:border-[#1E2E24] dark:bg-[#111B15]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-[#111814] dark:text-white">
                    No headlines cached yet
                  </p>
                  <p className="text-[11px] text-[#55665C] dark:text-[#90A698]">
                    {firstError
                      ? `Sync error: ${firstError}`
                      : 'Click Sync Sources to pull latest headlines.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleRetrySync()}
                  className="cursor-pointer rounded-md bg-[#006233] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  {syncing ? 'Syncing...' : 'Sync Sources'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {NEWS_SOURCES.map((source) => {
                  const status = hub?.statuses[source.id];
                  return (
                    <div
                      key={source.id}
                      className="rounded border border-[#DCE6DF] bg-[#FAFBF9] px-2.5 py-1.5 dark:border-[#213328] dark:bg-[#0D1611]"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[11px] font-semibold">
                          {source.shortName}
                        </span>
                        <span className="text-[10px] uppercase text-[#55665C] dark:text-[#90A698]">
                          {source.language}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-[#6A7B71] dark:text-[#829789]">
                        {status?.lastCheckedAt
                          ? status.ok
                            ? `${status.itemCount} items`
                            : (status.errorMessage ?? 'Error')
                          : 'Pending'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {featured.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => navigateTo(article.url)}
                  className="group block w-full cursor-pointer rounded-lg border border-[#DCE6DF] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#006233] dark:border-[#1E2E24] dark:bg-[#111B15] dark:hover:border-[#4CD489]"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={
                          article.isOfficialWire
                            ? 'rounded bg-[#E8F5EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#006233] dark:bg-[#143322] dark:text-[#68E39E]'
                            : 'rounded bg-[#EEF2EF] px-1.5 py-0.5 text-[10px] font-semibold text-[#3C4B42] dark:bg-[#1C2A21] dark:text-[#B4C5BA]'
                        }
                      >
                        {article.sourceName}
                      </span>
                      <span className="text-[10px] font-medium text-[#55665C] dark:text-[#90A698]">
                        {CATEGORY_LABELS[article.category]}
                      </span>
                    </div>
                    <span className="text-[10px] text-[#6A7B71] dark:text-[#829789]">
                      {formatRelativeTime(article.publishedAt)}
                    </span>
                  </div>
                  <p
                    dir={article.language === 'ar' ? 'rtl' : 'ltr'}
                    className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#111814] group-hover:text-[#006233] dark:text-[#ECF2EE] dark:group-hover:text-[#4CD489]"
                  >
                    {article.title}
                  </p>
                </button>
              ))}
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-[#DCE6DF] bg-white px-4 py-2.5 dark:border-[#1E2E24] dark:bg-[#111B15]">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            className="cursor-pointer rounded-full bg-[#006233] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#004D28] dark:bg-[#007A3D] dark:hover:bg-[#006233]"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            Open Full News Wire ({counts.en} EN / {counts.ar} AR / {counts.fr}{' '}
            FR)
          </button>

          <button
            type="button"
            className="cursor-pointer text-xs font-medium text-[#55665C] transition-colors hover:text-[#D21034] dark:text-[#90A698] dark:hover:text-[#F46B83]"
            onClick={() => navigateTo('https://www.reddit.com/r/Algeria_213')}
          >
            r/Algeria_213
          </button>
        </div>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
