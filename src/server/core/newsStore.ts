import { context, reddit, redis, settings } from '@devvit/web/server';
import {
  DEFAULT_MOD_CONFIG,
  LANGUAGE_ORDER,
  NEWS_SOURCES,
  type DigestHistoryEntry,
  type ModConfig,
  type NewsArticle,
  type NewsHubState,
  type NewsSource,
  type NewsSourceId,
  type SourceSyncStatus,
} from '../../shared/news';
import { parseNewsDataPayload } from './parsers';

const KEYS = {
  config: 'algeria213:config',
  articles: 'algeria213:articles',
  statuses: 'algeria213:statuses',
  lastSyncAt: 'algeria213:lastSyncAt',
  digestHistory: 'algeria213:digestHistory',
  digestDatePrefix: 'algeria213:digestPosted:',
  apiKey: 'algeria213:secret:newsdataApiKey',
};

const MAX_STORED_ARTICLES = 150;
const MAX_DIGEST_HISTORY = 14;
const ARTICLE_RETENTION_MS = 10 * 24 * 60 * 60 * 1000;

export const getModConfig = async (): Promise<ModConfig> => {
  const raw = await redis.get(KEYS.config);
  if (!raw) return structuredClone(DEFAULT_MOD_CONFIG);
  try {
    const parsed = JSON.parse(raw) as Partial<ModConfig>;
    return {
      enabledSources: {
        ...DEFAULT_MOD_CONFIG.enabledSources,
        ...(parsed.enabledSources ?? {}),
      },
      blockedKeywords: Array.isArray(parsed.blockedKeywords)
        ? parsed.blockedKeywords
        : [],
      autoDigestEnabled:
        typeof parsed.autoDigestEnabled === 'boolean'
          ? parsed.autoDigestEnabled
          : DEFAULT_MOD_CONFIG.autoDigestEnabled,
      autoDigestMaxItems:
        typeof parsed.autoDigestMaxItems === 'number'
          ? Math.min(15, Math.max(3, parsed.autoDigestMaxItems))
          : DEFAULT_MOD_CONFIG.autoDigestMaxItems,
      autoDigestIncludeArFr:
        typeof parsed.autoDigestIncludeArFr === 'boolean'
          ? parsed.autoDigestIncludeArFr
          : DEFAULT_MOD_CONFIG.autoDigestIncludeArFr,
      autoDigestFlairText:
        typeof parsed.autoDigestFlairText === 'string'
          ? parsed.autoDigestFlairText
          : DEFAULT_MOD_CONFIG.autoDigestFlairText,
    };
  } catch {
    return structuredClone(DEFAULT_MOD_CONFIG);
  }
};

export const saveModConfig = async (config: ModConfig): Promise<ModConfig> => {
  await redis.set(KEYS.config, JSON.stringify(config));
  return config;
};

export const getStoredArticles = async (): Promise<NewsArticle[]> => {
  const raw = await redis.get(KEYS.articles);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as NewsArticle[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const createInitialStatuses = (): Record<NewsSourceId, SourceSyncStatus> => {
  const statuses = {} as Record<NewsSourceId, SourceSyncStatus>;
  for (const source of NEWS_SOURCES) {
    statuses[source.id] = {
      sourceId: source.id,
      ok: true,
      lastCheckedAt: '',
      itemCount: 0,
    };
  }
  return statuses;
};

export const getStoredStatuses = async (): Promise<
  Record<NewsSourceId, SourceSyncStatus>
> => {
  const initial = createInitialStatuses();
  const raw = await redis.get(KEYS.statuses);
  if (!raw) return initial;
  try {
    const parsed = JSON.parse(raw) as Partial<
      Record<NewsSourceId, SourceSyncStatus>
    >;
    return {
      ...initial,
      ...parsed,
    };
  } catch {
    return initial;
  }
};

export const getDigestHistory = async (): Promise<DigestHistoryEntry[]> => {
  const raw = await redis.get(KEYS.digestHistory);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as DigestHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const recordDigestPosted = async (
  entry: DigestHistoryEntry
): Promise<DigestHistoryEntry[]> => {
  const current = await getDigestHistory();
  const updated = [entry, ...current].slice(0, MAX_DIGEST_HISTORY);
  await Promise.all([
    redis.set(KEYS.digestHistory, JSON.stringify(updated)),
    redis.set(`${KEYS.digestDatePrefix}${entry.dateKey}`, entry.postId),
  ]);
  return updated;
};

export const hasDigestBeenPostedForDate = async (
  dateKey: string
): Promise<boolean> => {
  const existing = await redis.get(`${KEYS.digestDatePrefix}${dateKey}`);
  return Boolean(existing);
};

export const isArticleBlocked = (
  article: NewsArticle,
  blockedKeywords: string[]
): boolean => {
  if (blockedKeywords.length === 0) return false;
  const text =
    `${article.title} ${article.summary} ${article.sourceName}`.toLowerCase();
  return blockedKeywords.some((kw) => {
    const needle = kw.trim().toLowerCase();
    return needle.length > 0 && text.includes(needle);
  });
};

const withTimeout = async <T>(
  promise: Promise<T>,
  ms: number,
  label: string
): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const saveNewsDataApiKey = async (apiKey: string): Promise<void> => {
  await redis.set(KEYS.apiKey, apiKey.trim());
};

export const getEffectiveApiKey = async (): Promise<string> => {
  const fromRedis = (await redis.get(KEYS.apiKey)) ?? '';
  if (fromRedis.trim()) return fromRedis.trim();
  const fromSettings = await settings
    .get<string>('newsdataApiKey')
    .catch(() => '');
  return typeof fromSettings === 'string' ? fromSettings.trim() : '';
};

const fetchSourceArticles = async (
  source: NewsSource,
  nowIso: string,
  apiKey: string
): Promise<NewsArticle[]> => {
  if (!apiKey) {
    throw new Error('Missing NewsData.io API key (paste it in the Mod tab)');
  }
  const url = `${source.feedUrl}&apikey=${encodeURIComponent(apiKey)}`;
  const response = await withTimeout(
    fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Algeria213NewsBot/1.0 (+https://www.reddit.com/r/Algeria_213)',
        Accept: 'application/json',
      },
    }),
    15000,
    source.shortName
  );

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const json: unknown = await response.json();
  return parseNewsDataPayload(json, source, nowIso);
};

const sortArticles = (articles: NewsArticle[]): NewsArticle[] => {
  return [...articles].sort((a, b) => {
    const timeDiff = Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
    if (timeDiff !== 0) return timeDiff;
    return (
      LANGUAGE_ORDER.indexOf(a.language) - LANGUAGE_ORDER.indexOf(b.language)
    );
  });
};

export const syncNewsFeeds = async (): Promise<{
  articles: NewsArticle[];
  statuses: Record<NewsSourceId, SourceSyncStatus>;
  lastSyncAt: string;
}> => {
  const nowIso = new Date().toISOString();
  const [config, existingArticles, statuses, apiKey] = await Promise.all([
    getModConfig(),
    getStoredArticles(),
    getStoredStatuses(),
    getEffectiveApiKey(),
  ]);

  const enabledSources = NEWS_SOURCES.filter(
    (source) => config.enabledSources[source.id]
  );

  const results = await Promise.allSettled(
    enabledSources.map((source) => fetchSourceArticles(source, nowIso, apiKey))
  );

  const freshByUrl = new Map<string, NewsArticle>();
  const failedSources = new Set<NewsSourceId>();

  results.forEach((result, index) => {
    const source = enabledSources[index]!;
    if (result.status === 'fulfilled') {
      const filtered = result.value.filter(
        (article) => !isArticleBlocked(article, config.blockedKeywords)
      );
      statuses[source.id] = {
        sourceId: source.id,
        ok: true,
        lastCheckedAt: nowIso,
        itemCount: filtered.length,
      };
      for (const article of filtered) {
        if (!freshByUrl.has(article.url)) {
          freshByUrl.set(article.url, article);
        }
      }
    } else {
      failedSources.add(source.id);
      const reason =
        result.reason instanceof Error
          ? result.reason.message
          : 'Fetch failed';
      console.error(`Source ${source.id} sync failed: ${reason}`);
      statuses[source.id] = {
        sourceId: source.id,
        ok: false,
        lastCheckedAt: nowIso,
        itemCount: statuses[source.id]?.itemCount ?? 0,
        errorMessage: reason,
      };
    }
  });

  // Preserve recent cached items from enabled sources (or if a source failed this run)
  const cutoffMs = Date.now() - ARTICLE_RETENTION_MS;
  for (const oldArticle of existingArticles) {
    if (!config.enabledSources[oldArticle.sourceId]) continue;
    if (isArticleBlocked(oldArticle, config.blockedKeywords)) continue;
    const publishedMs = Date.parse(oldArticle.publishedAt);
    if (!Number.isNaN(publishedMs) && publishedMs < cutoffMs) continue;
    if (!freshByUrl.has(oldArticle.url)) {
      // Keep older items from failed sources or earlier runs up to cap
      if (
        failedSources.has(oldArticle.sourceId) ||
        freshByUrl.size < MAX_STORED_ARTICLES
      ) {
        freshByUrl.set(oldArticle.url, oldArticle);
      }
    }
  }

  const merged = sortArticles(Array.from(freshByUrl.values())).slice(
    0,
    MAX_STORED_ARTICLES
  );

  await Promise.all([
    redis.set(KEYS.articles, JSON.stringify(merged)),
    redis.set(KEYS.statuses, JSON.stringify(statuses)),
    redis.set(KEYS.lastSyncAt, nowIso),
  ]);

  return { articles: merged, statuses, lastSyncAt: nowIso };
};

export const checkIsCurrentUserModerator = async (): Promise<{
  username: string | null;
  isModerator: boolean;
}> => {
  try {
    const username = (await reddit.getCurrentUsername()) ?? null;
    if (!username || !context.subredditName) {
      return { username, isModerator: false };
    }
    const mods = await reddit
      .getModerators({
        subredditName: context.subredditName,
        username,
        limit: 1,
      })
      .all();
    return { username, isModerator: mods.length > 0 };
  } catch {
    return { username: null, isModerator: false };
  }
};

export const getNewsHubState = async (
  ensurePopulated: boolean = true
): Promise<NewsHubState> => {
  const [
    config,
    cachedArticles,
    statuses,
    lastSyncAt,
    digestHistory,
    auth,
    apiKey,
  ] = await Promise.all([
    getModConfig(),
    getStoredArticles(),
    getStoredStatuses(),
    redis.get(KEYS.lastSyncAt),
    getDigestHistory(),
    checkIsCurrentUserModerator(),
    getEffectiveApiKey(),
  ]);

  let articles = cachedArticles;
  let effectiveStatuses = statuses;
  let effectiveLastSyncAt = lastSyncAt ?? null;

  const lastSyncMs = lastSyncAt ? Date.parse(lastSyncAt) : 0;
  const shouldAutoRetryEmpty =
    articles.length === 0 &&
    (!lastSyncAt || Number.isNaN(lastSyncMs) || Date.now() - lastSyncMs > 20_000);

  if (ensurePopulated && shouldAutoRetryEmpty) {
    try {
      const synced = await syncNewsFeeds();
      articles = synced.articles;
      effectiveStatuses = synced.statuses;
      effectiveLastSyncAt = synced.lastSyncAt;
    } catch {
      // Return empty state gracefully if upstream fetch fails on cold boot
    }
  }

  const visibleArticles = articles.filter(
    (article) =>
      config.enabledSources[article.sourceId] &&
      !isArticleBlocked(article, config.blockedKeywords)
  );

  return {
    articles: visibleArticles,
    config,
    statuses: effectiveStatuses,
    lastSyncAt: effectiveLastSyncAt,
    digestHistory,
    isModerator: auth.isModerator,
    hasApiKey: apiKey.length > 0,
    username: auth.username,
    subredditName: context.subredditName || 'Algeria_213',
  };
};

export const getLastSyncAtMs = async (): Promise<number> => {
  const raw = await redis.get(KEYS.lastSyncAt);
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? 0 : ms;
};
