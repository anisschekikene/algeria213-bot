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
import {
  AlgeriaCrescentBadge,
  AlgeriaFlagBar,
} from './components/AlgeriaEmblem';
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

  // Mod panel draft fields
  const [newKeyword, setNewKeyword] = useState('');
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
    <div className="flex min-h-screen flex-col bg-[#F7F9F8] text-[#111814] dark:bg-[#0B120E] dark:text-[#ECF2EE]">
      <AlgeriaFlagBar />

      <header className="sticky top-0 z-20 border-b border-[#DCE6DF] bg-white/95 backdrop-blur dark:border-[#1E2E24] dark:bg-[#111B15]/95">
        <div className="mx-auto max-w-4xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlgeriaCrescentBadge size={34} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-[#006233] dark:text-[#4CD489] sm:text-lg">
                    r/Algeria_213 National News Wire
                  </h1>
                  <span className="rounded bg-[#D21034] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    DZ
                  </span>
                </div>
                <p className="text-xs text-[#55665C] dark:text-[#90A698]">
                  Local Algerian press wires (English primary, Arabic, French)
                  {hub?.lastSyncAt
                    ? ` | Updated ${formatRelativeTime(hub.lastSyncAt)}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {hub?.isModerator ? (
                <div className="inline-flex rounded-lg border border-[#DCE6DF] bg-[#F2F6F3] p-0.5 dark:border-[#213328] dark:bg-[#0D1611]">
                  <button
                    type="button"
                    onClick={() => setActiveView('wire')}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      activeView === 'wire'
                        ? 'bg-[#006233] text-white'
                        : 'text-[#44554B] hover:text-[#111814] dark:text-[#9AB0A2] dark:hover:text-white'
                    }`}
                  >
                    News Wire
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('mod')}
                    className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      activeView === 'mod'
                        ? 'bg-[#D21034] text-white'
                        : 'text-[#44554B] hover:text-[#111814] dark:text-[#9AB0A2] dark:hover:text-white'
                    }`}
                  >
                    Mod Controls
                  </button>
                </div>
              ) : null}

              <button
                type="button"
                disabled={busy || loading}
                onClick={() => void handleRefresh()}
                className="cursor-pointer rounded-lg border border-[#006233]/30 bg-[#E8F5EE] px-3 py-1.5 text-xs font-semibold text-[#006233] transition-colors hover:bg-[#D5ECE0] disabled:opacity-50 dark:border-[#4CD489]/30 dark:bg-[#143322] dark:text-[#68E39E] dark:hover:bg-[#1A422C]"
              >
                {busy ? 'Syncing...' : 'Refresh'}
              </button>
            </div>
          </div>

          {activeView === 'wire' ? (
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {LANGUAGE_TABS.map((tab) => {
                  const isActive = languageTab === tab.id;
                  const count = langCounts[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setLanguageTab(tab.id)}
                      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#006233] text-white dark:bg-[#007A3D]'
                          : 'border border-[#DCE6DF] bg-white text-[#3C4B42] hover:border-[#006233] dark:border-[#213328] dark:bg-[#15221A] dark:text-[#B4C5BA]'
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search headlines or sources..."
                className="w-full rounded-lg border border-[#DCE6DF] bg-[#F7F9F8] px-3 py-1.5 text-xs text-[#111814] placeholder-[#6A7B71] focus:border-[#006233] focus:outline-none dark:border-[#213328] dark:bg-[#0D1611] dark:text-[#ECF2EE] dark:placeholder-[#7A8F82] sm:w-60"
              />
            </div>
          ) : null}
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-4">
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-xl border border-[#DCE6DF] bg-white dark:border-[#1E2E24] dark:bg-[#111B15]"
              />
            ))}
          </div>
        ) : activeView === 'mod' && hub?.isModerator ? (
          <div className="space-y-5">
            <section className="rounded-xl border border-[#DCE6DF] bg-white p-4 dark:border-[#1E2E24] dark:bg-[#111B15]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#111814] dark:text-white">
                    Verified Algerian Sources
                  </h2>
                  <p className="text-xs text-[#55665C] dark:text-[#90A698]">
                    Toggle outlets included in the wire and scheduled syncs
                    (runs every 30 min).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRefresh()}
                  className="cursor-pointer rounded-lg bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Sync Feeds Now
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {NEWS_SOURCES.map((source) => {
                  const enabled = hub.config.enabledSources[source.id];
                  const status = hub.statuses[source.id];
                  return (
                    <div
                      key={source.id}
                      className="flex items-start justify-between gap-3 rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] p-3 dark:border-[#213328] dark:bg-[#0D1611]"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[#111814] dark:text-white">
                            {source.name}
                          </span>
                          <span className="rounded bg-[#E8F5EE] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#006233] dark:bg-[#143322] dark:text-[#68E39E]">
                            {source.language}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#55665C] dark:text-[#90A698]">
                          {source.description}
                        </p>
                        <p className="mt-1 text-[10px] text-[#6A7B71] dark:text-[#7E9486]">
                          {status?.lastCheckedAt
                            ? status.ok
                              ? `OK | ${status.itemCount} items | ${formatRelativeTime(status.lastCheckedAt)}`
                              : `Error: ${status.errorMessage ?? 'Fetch failed'}`
                            : 'Pending first sync'}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleToggleSource(source.id, !enabled)}
                        className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                          enabled
                            ? 'bg-[#006233] text-white hover:bg-[#004D28]'
                            : 'bg-[#E3E9E5] text-[#4C5C52] hover:bg-[#D2DCD6] dark:bg-[#1C2A21] dark:text-[#9AB0A2]'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Paused'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl border border-[#DCE6DF] bg-white p-4 dark:border-[#1E2E24] dark:bg-[#111B15]">
              <h2 className="text-sm font-bold text-[#111814] dark:text-white">
                Keyword Blocklist
              </h2>
              <p className="mt-0.5 text-xs text-[#55665C] dark:text-[#90A698]">
                Hide articles matching any blocked word or phrase from both the
                wire and daily digest.
              </p>

              <form onSubmit={(e) => void handleAddKeyword(e)} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  placeholder="Add keyword or phrase to filter..."
                  className="flex-1 rounded-lg border border-[#DCE6DF] bg-[#F7F9F8] px-3 py-1.5 text-xs text-[#111814] focus:border-[#006233] focus:outline-none dark:border-[#213328] dark:bg-[#0D1611] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy || newKeyword.trim().length < 2}
                  className="cursor-pointer rounded-lg bg-[#006233] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Block
                </button>
              </form>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {hub.config.blockedKeywords.length === 0 ? (
                  <span className="text-xs text-[#6A7B71] dark:text-[#829789]">
                    No blocked keywords configured.
                  </span>
                ) : (
                  hub.config.blockedKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => void handleRemoveKeyword(kw)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F2C6CE] bg-[#FDECEF] px-2.5 py-1 text-xs font-medium text-[#9E0E29] hover:bg-[#FAD6DD] dark:border-[#4A1C25] dark:bg-[#2A1217] dark:text-[#F48FA0]"
                    >
                      <span>{kw}</span>
                      <span aria-hidden="true">x</span>
                    </button>
                  ))
                )}
              </div>
            </section>

            <section className="rounded-xl border border-[#DCE6DF] bg-white p-4 dark:border-[#1E2E24] dark:bg-[#111B15]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#111814] dark:text-white">
                    Daily Auto-Digest Post
                  </h2>
                  <p className="mt-0.5 text-xs text-[#55665C] dark:text-[#90A698]">
                    Publishes a clean English-first national news roundup at
                    20:00 Algeria time (19:00 UTC) when enabled.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePostDigestNow()}
                  className="cursor-pointer rounded-lg bg-[#D21034] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B00D2B] disabled:opacity-50"
                >
                  Post Digest Now
                </button>
              </div>

              <form
                onSubmit={(e) => void handleSaveDigestSettings(e)}
                className="mt-4 space-y-3"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] px-3 py-2.5 dark:border-[#213328] dark:bg-[#0D1611]">
                    <span className="text-xs font-semibold">
                      Enable Daily Auto-Digest
                    </span>
                    <input
                      type="checkbox"
                      checked={digestEnabled}
                      onChange={(e) => setDigestEnabled(e.target.checked)}
                      className="h-4 w-4 accent-[#006233]"
                    />
                  </label>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] px-3 py-2.5 dark:border-[#213328] dark:bg-[#0D1611]">
                    <span className="text-xs font-semibold">
                      Include AR & FR Highlights
                    </span>
                    <input
                      type="checkbox"
                      checked={digestIncludeArFr}
                      onChange={(e) => setDigestIncludeArFr(e.target.checked)}
                      className="h-4 w-4 accent-[#006233]"
                    />
                  </label>

                  <label className="block rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] px-3 py-2 dark:border-[#213328] dark:bg-[#0D1611]">
                    <span className="block text-[11px] font-semibold text-[#55665C] dark:text-[#90A698]">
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

                  <label className="block rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] px-3 py-2 dark:border-[#213328] dark:bg-[#0D1611]">
                    <span className="block text-[11px] font-semibold text-[#55665C] dark:text-[#90A698]">
                      Post Flair Label (matched if available)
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
                  className="cursor-pointer rounded-lg bg-[#006233] px-4 py-2 text-xs font-semibold text-white hover:bg-[#004D28] disabled:opacity-50"
                >
                  Save Digest Settings
                </button>
              </form>

              {hub.digestHistory.length > 0 ? (
                <div className="mt-4 border-t border-[#DCE6DF] pt-3 dark:border-[#213328]">
                  <h3 className="mb-2 text-xs font-bold text-[#111814] dark:text-white">
                    Recent Digest Posts
                  </h3>
                  <div className="space-y-1.5">
                    {hub.digestHistory.slice(0, 5).map((entry) => (
                      <button
                        key={entry.postId}
                        type="button"
                        onClick={() => navigateTo(entry.postUrl)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#DCE6DF] bg-[#FAFBF9] px-3 py-2 text-left text-xs hover:border-[#006233] dark:border-[#213328] dark:bg-[#0D1611]"
                      >
                        <span className="truncate font-semibold text-[#006233] dark:text-[#4CD489]">
                          {entry.title}
                        </span>
                        <span className="ml-2 shrink-0 text-[11px] text-[#55665C] dark:text-[#90A698]">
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
            <div className="mb-4 flex flex-wrap items-center gap-1.5">
              {CATEGORY_OPTIONS.map((cat) => {
                const isActive = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#D21034] text-white'
                        : 'bg-white text-[#44554B] ring-1 ring-[#DCE6DF] hover:ring-[#006233] dark:bg-[#111B15] dark:text-[#B4C5BA] dark:ring-[#213328]'
                    }`}
                  >
                    {cat === 'all' ? 'All Topics' : CATEGORY_LABELS[cat]}
                  </button>
                );
              })}
            </div>

            {filteredArticles.length === 0 ? (
              <div className="rounded-xl border border-[#DCE6DF] bg-white p-8 text-center dark:border-[#1E2E24] dark:bg-[#111B15]">
                <p className="text-sm font-semibold text-[#111814] dark:text-white">
                  No matching stories found
                </p>
                <p className="mt-1 text-xs text-[#55665C] dark:text-[#90A698]">
                  Try switching language tabs, clearing the topic filter, or
                  hitting Refresh.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredArticles.map((article) => {
                  const isArabic = article.language === 'ar';
                  return (
                    <article
                      key={article.id}
                      className="flex flex-col justify-between rounded-xl border border-[#DCE6DF] bg-white p-4 transition-colors hover:border-[#006233] dark:border-[#1E2E24] dark:bg-[#111B15] dark:hover:border-[#4CD489]"
                    >
                      <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={
                                article.isOfficialWire
                                  ? 'rounded bg-[#E8F5EE] px-2 py-0.5 text-[10px] font-bold text-[#006233] dark:bg-[#143322] dark:text-[#68E39E]'
                                  : 'rounded bg-[#EEF2EF] px-2 py-0.5 text-[10px] font-bold text-[#3C4B42] dark:bg-[#1C2A21] dark:text-[#B4C5BA]'
                              }
                            >
                              {article.sourceName}
                            </span>
                            <span className="rounded border border-[#DCE6DF] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#55665C] dark:border-[#213328] dark:text-[#90A698]">
                              {article.language}
                            </span>
                            <span className="text-[10px] font-semibold text-[#D21034] dark:text-[#F46B83]">
                              {CATEGORY_LABELS[article.category]}
                            </span>
                          </div>
                          <span className="text-[11px] text-[#6A7B71] dark:text-[#829789]">
                            {formatRelativeTime(article.publishedAt)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigateTo(article.url)}
                          dir={isArabic ? 'rtl' : 'ltr'}
                          lang={article.language}
                          className={`block w-full cursor-pointer text-sm font-bold leading-snug text-[#111814] transition-colors hover:text-[#006233] dark:text-[#ECF2EE] dark:hover:text-[#4CD489] ${
                            isArabic ? 'text-right' : 'text-left'
                          }`}
                        >
                          {article.title}
                        </button>

                        {article.summary ? (
                          <p
                            dir={isArabic ? 'rtl' : 'ltr'}
                            lang={article.language}
                            className={`mt-2 line-clamp-3 text-xs leading-relaxed text-[#55665C] dark:text-[#9AB0A2] ${
                              isArabic ? 'text-right' : 'text-left'
                            }`}
                          >
                            {article.summary}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[#EDF2EE] pt-2.5 dark:border-[#1A2920]">
                        <button
                          type="button"
                          onClick={() => navigateTo(article.url)}
                          className="cursor-pointer text-xs font-semibold text-[#006233] hover:underline dark:text-[#4CD489]"
                        >
                          Read full article
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#DCE6DF] bg-white px-4 py-3 dark:border-[#1E2E24] dark:bg-[#111B15]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 text-xs text-[#55665C] dark:text-[#90A698]">
          <span>
            Sources: APS (EN), AllAfrica Algeria (EN), El Khabar (AR), Echorouk
            (AR), TSA (FR), Le Soir d Algerie (FR)
          </span>
          <button
            type="button"
            onClick={() => navigateTo('https://www.reddit.com/r/Algeria_213')}
            className="cursor-pointer font-semibold text-[#006233] hover:text-[#D21034] dark:text-[#4CD489] dark:hover:text-[#F46B83]"
          >
            Back to r/Algeria_213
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
