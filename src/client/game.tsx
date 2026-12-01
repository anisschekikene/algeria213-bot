import './index.css';

import { navigateTo, showToast } from '@devvit/web/client';
import {
  StrictMode,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import { createRoot } from 'react-dom/client';
import {
  NEWS_SOURCES,
  type NewsCategory,
  type NewsHubState,
  type NewsLanguage,
  type NewsSourceId,
} from '../shared/news';
import { AlgeriaMark } from './components/AlgeriaEmblem';
import { CATEGORY_LABELS, formatRelativeTime } from './utils';
import { trpc } from './trpc';

type ActiveView = 'wire' | 'mod';
type LanguageFilter = NewsLanguage | 'all';
type CategoryFilter = NewsCategory | 'all';

const LANGUAGE_TABS: { id: LanguageFilter; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ar', label: 'العربية' },
  { id: 'fr', label: 'Français' },
  { id: 'all', label: 'All' },
];

const CATEGORY_OPTIONS: CategoryFilter[] = [
  'all',
  'national',
  'economy',
  'diplomacy',
  'culture',
  'sports',
  'tech',
];

export const App = () => {
  const [hub, setHub] = useState<NewsHubState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('wire');
  const [languageTab, setLanguageTab] = useState<LanguageFilter>('en');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [newKeyword, setNewKeyword] = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState('');
  const [digestEnabled, setDigestEnabled] = useState(false);
  const [digestMaxItems, setDigestMaxItems] = useState(8);
  const [digestIncludeArFr, setDigestIncludeArFr] = useState(true);
  const [digestFlairText, setDigestFlairText] = useState('National News');

  const syncFormWithHub = (data: NewsHubState) => {
    setHub(data);
    setDigestEnabled(data.config.autoDigestEnabled);
    setDigestMaxItems(data.config.autoDigestMaxItems);
    setDigestIncludeArFr(data.config.autoDigestIncludeArFr);
    setDigestFlairText(data.config.autoDigestFlairText);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await trpc.news.getHubState.query();
        if (active) {
          syncFormWithHub(data);
        }
      } catch {
        if (active) {
          showToast('Failed to load news wire');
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

  const articles = useMemo(() => hub?.articles ?? [], [hub?.articles]);

  const langCounts = useMemo(() => {
    return {
      en: articles.filter((a) => a.language === 'en').length,
      ar: articles.filter((a) => a.language === 'ar').length,
      fr: articles.filter((a) => a.language === 'fr').length,
      all: articles.length,
    };
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return articles.filter((article) => {
      if (languageTab !== 'all' && article.language !== languageTab) {
        return false;
      }
      if (categoryFilter !== 'all' && article.category !== categoryFilter) {
        return false;
      }
      if (query) {
        const hay =
          `${article.title} ${article.summary} ${article.sourceName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [articles, languageTab, categoryFilter, searchQuery]);

  const handleRefresh = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = hub?.isModerator
        ? await trpc.mod.syncNow.mutate()
        : await trpc.news.refreshIfStale.mutate();
      syncFormWithHub(updated);
      showToast('News wire refreshed');
    } catch {
      showToast('Refresh failed');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleSource = async (
    sourceId: NewsSourceId,
    enabled: boolean
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await trpc.mod.toggleSource.mutate({
        sourceId,
        enabled,
      });
      syncFormWithHub(updated);
      showToast(`${sourceId} ${enabled ? 'enabled' : 'disabled'}`);
    } catch {
      showToast('Could not update source');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveApiKey = async (e: FormEvent) => {
    e.preventDefault();
    const key = apiKeyDraft.trim();
    if (key.length < 6 || busy) return;
    setBusy(true);
    try {
      const updated = await trpc.mod.setApiKey.mutate({ apiKey: key });
      syncFormWithHub(updated);
      setApiKeyDraft('');
      showToast('API key saved and feeds synced');
    } catch {
      showToast('Could not save API key');
    } finally {
      setBusy(false);
    }
  };

  const handleAddKeyword = async (e: FormEvent) => {
    e.preventDefault();
    const kw = newKeyword.trim();
    if (kw.length < 2 || busy) return;
    setBusy(true);
    try {
      const updated = await trpc.mod.addBlockedKeyword.mutate({ keyword: kw });
      syncFormWithHub(updated);
      setNewKeyword('');
      showToast(`Blocked keyword "${kw}"`);
    } catch {
      showToast('Could not add keyword');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveKeyword = async (keyword: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await trpc.mod.removeBlockedKeyword.mutate({ keyword });
      syncFormWithHub(updated);
      showToast(`Removed "${keyword}"`);
    } catch {
      showToast('Could not remove keyword');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDigestSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const updated = await trpc.mod.updateDigestSettings.mutate({
        autoDigestEnabled: digestEnabled,
        autoDigestMaxItems: digestMaxItems,
        autoDigestIncludeArFr: digestIncludeArFr,
        autoDigestFlairText: digestFlairText,
      });
      syncFormWithHub(updated);
      showToast('Digest settings saved');
    } catch {
      showToast('Could not save digest settings');
    } finally {
      setBusy(false);
    }
  };

  const handlePostDigestNow = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const response = await trpc.mod.postDigestNow.mutate();
      syncFormWithHub(response.hubState);
      if (response.result.posted) {
        showToast('Digest posted to subreddit');
      } else {
        showToast(response.result.reason);
      }
    } catch {
      showToast('Failed to publish digest post');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col border-t-2 border-[#006233] bg-white text-[#111315] dark:bg-[#0E1113] dark:text-[#EDEFF1]">
      <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0E1113]">
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
            <div className="flex items-center gap-2.5">
              <AlgeriaMark size={24} />
              <div>
                <h1 className="text-base font-bold tracking-tight">
                  r/Algeria_213 National News Wire
                </h1>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Algerian press wires (EN / AR / FR)
                  {hub?.lastSyncAt
                    ? ` · Updated ${formatRelativeTime(hub.lastSyncAt)}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hub?.isModerator ? (
                <div className="inline-flex rounded border border-neutral-200 bg-neutral-100 p-0.5 text-xs dark:border-neutral-800 dark:bg-neutral-900">
                  <button
                    type="button"
                    onClick={() => setActiveView('wire')}
                    className={`cursor-pointer rounded-sm px-2.5 py-1 font-medium ${
                      activeView === 'wire'
                        ? 'bg-white text-[#111315] shadow-xs dark:bg-neutral-800 dark:text-white'
                        : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                  >
                    Wire
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('mod')}
                    className={`cursor-pointer rounded-sm px-2.5 py-1 font-medium ${
                      activeView === 'mod'
                        ? 'bg-white text-[#D21034] shadow-xs dark:bg-neutral-800 dark:text-[#F46B83]'
                        : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                    }`}
                  >
                    Mod
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                disabled={busy || loading}
                onClick={() => void handleRefresh()}
                className="cursor-pointer rounded border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                {busy ? 'Syncing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {activeView === 'wire' ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <nav className="flex items-center gap-5 overflow-x-auto">
                {LANGUAGE_TABS.map((tab) => {
                  const isActive = languageTab === tab.id;
                  const count = langCounts[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLanguageTab(tab.id)}
                      className={`shrink-0 cursor-pointer border-b-2 pb-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[#006233] text-[#006233] dark:border-[#3DB877] dark:text-[#3DB877]'
                          : 'border-transparent text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </nav>

              <div className="pb-2">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search headlines..."
                  className="w-full rounded border border-neutral-300 bg-neutral-50 px-2.5 py-1 text-xs text-[#111315] placeholder-neutral-400 focus:border-[#006233] focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-[#EDEFF1] sm:w-52"
                />
              </div>
            </div>
          ) : null}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-4">
        {loading ? (
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="py-4">
                <div className="h-3 w-28 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="mt-2 h-3 w-full animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            ))}
          </div>
        ) : activeView === 'mod' && hub?.isModerator ? (
          <div className="space-y-6">
            <section className="rounded border border-neutral-200 p-3.5 dark:border-neutral-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">NewsData.io API Key</h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {hub.hasApiKey
                      ? 'Configured (stored server-side in Redis). Enter a new key below to replace it.'
                      : 'Paste your NewsData.io API key to activate syncing.'}
                  </p>
                </div>
              </div>
              <form
                onSubmit={(e) => void handleSaveApiKey(e)}
                className="mt-2.5 flex gap-2"
              >
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="pub_..."
                  className="flex-1 rounded border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-xs focus:border-[#006233] focus:outline-none dark:border-neutral-700 dark:bg-neutral-900"
                />
                <button
                  type="submit"
                  disabled={busy || apiKeyDraft.trim().length < 6}
                  className="cursor-pointer rounded bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Save Key
                </button>
              </form>
            </section>

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">Sources</h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Background sync runs every 30 minutes.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRefresh()}
                  className="cursor-pointer rounded bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Sync Feeds Now
                </button>
              </div>

              <div className="divide-y divide-neutral-200 rounded border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
                {NEWS_SOURCES.map((source) => {
                  const enabled = hub.config.enabledSources[source.id];
                  const status = hub.statuses[source.id];
                  return (
                    <div
                      key={source.id}
                      className="flex items-center justify-between gap-4 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold">{source.name}</span>
                          <span className="uppercase text-neutral-400">
                            {source.language}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-neutral-500 dark:text-neutral-400">
                          {status?.lastCheckedAt
                            ? status.ok
                              ? `OK · ${status.itemCount} items · ${formatRelativeTime(status.lastCheckedAt)}`
                              : `Error: ${status.errorMessage ?? 'Fetch failed'}`
                            : 'Pending first sync'}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleToggleSource(source.id, !enabled)
                        }
                        className={`shrink-0 cursor-pointer rounded px-2.5 py-1 text-xs font-medium ${
                          enabled
                            ? 'bg-[#006233] text-white hover:bg-[#004D28]'
                            : 'border border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Paused'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <h2 className="text-sm font-bold">Blocked Keywords</h2>
              <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                Articles matching any blocked word are hidden from the wire and
                roundup posts.
              </p>

              <form
                onSubmit={(e) => void handleAddKeyword(e)}
                className="mt-3 flex gap-2"
              >
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add keyword or phrase..."
                  className="flex-1 rounded border border-neutral-300 bg-neutral-50 px-3 py-1.5 text-xs focus:border-[#006233] focus:outline-none dark:border-neutral-700 dark:bg-neutral-900"
                />
                <button
                  type="submit"
                  disabled={busy || newKeyword.trim().length < 2}
                  className="cursor-pointer rounded bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Block
                </button>
              </form>

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {hub.config.blockedKeywords.length === 0 ? (
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">
                    None configured.
                  </span>
                ) : (
                  hub.config.blockedKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => void handleRemoveKeyword(kw)}
                      className="cursor-pointer rounded border border-neutral-300 px-2 py-0.5 text-xs text-neutral-700 hover:border-[#D21034] hover:text-[#D21034] dark:border-neutral-700 dark:text-neutral-300"
                    >
                      {kw} x
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold">Daily Auto-Digest Post</h2>
                  <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                    Posts a roundup thread at 20:00 Algeria time (19:00 UTC)
                    when enabled.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePostDigestNow()}
                  className="cursor-pointer rounded bg-[#D21034] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B00D2B] disabled:opacity-50"
                >
                  Post Digest Now
                </button>
              </div>

              <form
                onSubmit={(e) => void handleSaveDigestSettings(e)}
                className="mt-4 space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-between rounded border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="text-xs font-medium">
                      Enable Daily Auto-Digest
                    </span>
                    <input
                      type="checkbox"
                      checked={digestEnabled}
                      onChange={(e) => setDigestEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#006233]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="text-xs font-medium">
                      Include AR & FR Highlights
                    </span>
                    <input
                      type="checkbox"
                      checked={digestIncludeArFr}
                      onChange={(e) => setDigestIncludeArFr(e.target.checked)}
                      className="h-4 w-4 accent-[#006233]"
                    />
                  </label>

                  <label className="block rounded border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">
                      Max English Headlines (3 to 15)
                    </span>
                    <input
                      type="number"
                      min={3}
                      max={15}
                      value={digestMaxItems}
                      onChange={(e) =>
                        setDigestMaxItems(
                          Math.min(15, Math.max(3, Number(e.target.value) || 8))
                        )
                      }
                      className="mt-1 w-full bg-transparent text-xs font-semibold focus:outline-none"
                    />
                  </label>

                  <label className="block rounded border border-neutral-200 px-3 py-2 dark:border-neutral-800">
                    <span className="block text-[11px] text-neutral-500 dark:text-neutral-400">
                      Post Flair Label
                    </span>
                    <input
                      type="text"
                      maxLength={40}
                      value={digestFlairText}
                      onChange={(e) => setDigestFlairText(e.target.value)}
                      placeholder="National News"
                      className="mt-1 w-full bg-transparent text-xs font-semibold focus:outline-none"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="cursor-pointer rounded bg-[#006233] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Save Settings
                </button>
              </form>

              {hub.digestHistory.length > 0 ? (
                <div className="mt-4 border-t border-neutral-200 pt-3 dark:border-neutral-800">
                  <h3 className="mb-2 text-xs font-bold">Recent Digests</h3>
                  <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                    {hub.digestHistory.slice(0, 5).map((entry) => (
                      <button
                        key={entry.postId}
                        type="button"
                        onClick={() => navigateTo(entry.postUrl)}
                        className="flex w-full cursor-pointer items-center justify-between py-2 text-left text-xs hover:text-[#006233] dark:hover:text-[#3DB877]"
                      >
                        <span className="truncate font-medium">
                          {entry.title}
                        </span>
                        <span className="ml-2 shrink-0 text-neutral-500 dark:text-neutral-400">
                          {entry.articleCount} stories
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          </div>
        ) : (
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3 border-b border-neutral-200 pb-2.5 text-xs dark:border-neutral-800">
              {CATEGORY_OPTIONS.map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`cursor-pointer font-medium transition-colors ${
                      isActive
                        ? 'text-[#D21034] dark:text-[#F46B83]'
                        : 'text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                    }`}
                  >
                    {cat === 'all' ? 'All Topics' : CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            {filteredArticles.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-semibold">No stories available</p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {articles.length === 0
                    ? 'Waiting for source sync or domain approval.'
                    : 'Try another language tab, topic, or search term.'}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {filteredArticles.map((article) => {
                  const isArabic = article.language === 'ar';
                  return (
                    <li key={article.id} className="py-3.5">
                      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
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
                        <span className="uppercase">{article.language}</span>
                        <span>·</span>
                        <span>{CATEGORY_LABELS[article.category]}</span>
                        <span>·</span>
                        <span>{formatRelativeTime(article.publishedAt)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigateTo(article.url)}
                        dir={isArabic ? 'rtl' : 'ltr'}
                        lang={article.language}
                        className={`block w-full cursor-pointer text-[15px] font-semibold leading-snug text-[#111315] hover:text-[#006233] dark:text-[#EDEFF1] dark:hover:text-[#3DB877] ${
                          isArabic ? 'text-right' : 'text-left'
                        }`}
                      >
                        {article.title}
                      </button>

                      {article.summary ? (
                        <p
                          dir={isArabic ? 'rtl' : 'ltr'}
                          lang={article.language}
                          className={`mt-1 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400 ${
                            isArabic ? 'text-right' : 'text-left'
                          }`}
                        >
                          {article.summary}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <span>Powered by NewsData.io Algeria API (EN / AR / FR)</span>
          <button
            type="button"
            onClick={() => navigateTo('https://www.reddit.com/r/Algeria_213')}
            className="cursor-pointer font-medium hover:text-[#111315] dark:hover:text-white"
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
    <App />
  </StrictMode>
);
