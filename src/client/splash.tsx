import './index.css';

import { navigateTo, requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NEWS_SOURCES, type NewsHubState } from '../shared/news';
import { AlgeriaMark } from './components/AlgeriaEmblem';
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
  ).slice(0, 5);

  const firstError = hub
    ? Object.values(hub.statuses).find((s) => !s.ok && s.errorMessage)
        ?.errorMessage
    : undefined;

  return (
    <div className="flex min-h-screen flex-col justify-between border-t-2 border-[#006233] bg-white text-[#111315] dark:bg-[#0E1113] dark:text-[#EDEFF1]">
      <div>
        <header className="border-b border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlgeriaMark size={20} />
              <h1 className="text-sm font-bold tracking-tight">
                r/Algeria_213 News Wire
              </h1>
            </div>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {hub?.lastSyncAt
                ? `Updated ${formatRelativeTime(hub.lastSyncAt)}`
                : 'EN / AR / FR / TZ'}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4">
          {loading ? (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {[0, 1, 2, 3].map((row) => (
                <div key={row} className="py-3">
                  <div className="h-3 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="mt-1.5 h-4 w-4/5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="py-6 text-center text-xs text-neutral-600 dark:text-neutral-400">
              Could not load headlines. Open the full wire to retry.
            </div>
          ) : featured.length === 0 ? (
            <div className="py-4">
              <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                  <p className="text-xs font-semibold">No headlines cached yet</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {firstError ?? 'Click Sync to fetch the latest feeds.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleRetrySync()}
                  className="cursor-pointer rounded bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  {syncing ? 'Syncing...' : 'Sync'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-neutral-200 pt-2.5 text-[11px] dark:border-neutral-800 sm:grid-cols-3">
                {NEWS_SOURCES.map((source) => {
                  const status = hub?.statuses[source.id];
                  return (
                    <div
                      key={source.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">
                        {source.shortName}
                      </span>
                      <span className="shrink-0 text-neutral-500 dark:text-neutral-400">
                        {status?.lastCheckedAt
                          ? status.ok
                            ? `${status.itemCount}`
                            : 'Blocked'
                          : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {featured.map((article) => (
                <li key={article.id}>
                  <button
                    type="button"
                    onClick={() => navigateTo(article.url)}
                    className="group block w-full cursor-pointer py-2.5 text-left"
                  >
                    <div className="mb-0.5 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span
                        className={
                          article.isOfficialWire
                            ? 'font-semibold text-[#006233] dark:text-[#3DB877]'
                            : 'font-medium text-neutral-700 dark:text-neutral-300'
                        }
                      >
                        {article.sourceName}
                      </span>
                      <span>·</span>
                      <span>{CATEGORY_LABELS[article.category]}</span>
                      <span>·</span>
                      <span>{formatRelativeTime(article.publishedAt)}</span>
                    </div>
                    <p
                      dir={article.language === 'ar' ? 'rtl' : 'ltr'}
                      className="line-clamp-2 text-[13px] font-semibold leading-snug text-[#111315] group-hover:text-[#006233] dark:text-[#EDEFF1] dark:group-hover:text-[#3DB877]"
                    >
                      {article.title}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </main>
      </div>

      <footer className="border-t border-neutral-200 px-4 py-2.5 dark:border-neutral-800">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            className="cursor-pointer rounded bg-[#006233] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#004D28]"
            onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          >
            Open Full News Wire
          </button>

          <button
            type="button"
            className="cursor-pointer text-xs text-neutral-500 transition-colors hover:text-[#111315] dark:text-neutral-400 dark:hover:text-white"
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
