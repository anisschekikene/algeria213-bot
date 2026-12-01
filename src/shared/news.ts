export type NewsLanguage = 'en' | 'ar' | 'fr';

export type NewsCategory =
  | 'national'
  | 'economy'
  | 'diplomacy'
  | 'tech'
  | 'culture'
  | 'sports';

export type NewsSourceId = 'newsdata-en' | 'newsdata-ar' | 'newsdata-fr';

export type NewsSourceFormat = 'newsdata-json';

export type NewsSource = {
  id: NewsSourceId;
  name: string;
  shortName: string;
  language: NewsLanguage;
  format: NewsSourceFormat;
  feedUrl: string;
  siteUrl: string;
  description: string;
  isOfficialWire: boolean;
  defaultEnabled: boolean;
};

export type NewsArticle = {
  id: string;
  title: string;
  url: string;
  sourceId: NewsSourceId;
  sourceName: string;
  language: NewsLanguage;
  category: NewsCategory;
  publishedAt: string;
  summary: string;
  isOfficialWire: boolean;
};

export type SourceSyncStatus = {
  sourceId: NewsSourceId;
  ok: boolean;
  lastCheckedAt: string;
  itemCount: number;
  errorMessage?: string;
};

export type ModConfig = {
  enabledSources: Record<NewsSourceId, boolean>;
  blockedKeywords: string[];
  autoDigestEnabled: boolean;
  autoDigestMaxItems: number;
  autoDigestIncludeArFr: boolean;
  autoDigestFlairText: string;
};

export type DigestHistoryEntry = {
  dateKey: string;
  postId: string;
  postUrl: string;
  title: string;
  createdAt: string;
  articleCount: number;
};

export type NewsHubState = {
  articles: NewsArticle[];
  config: ModConfig;
  statuses: Record<NewsSourceId, SourceSyncStatus>;
  lastSyncAt: string | null;
  digestHistory: DigestHistoryEntry[];
  isModerator: boolean;
  hasApiKey: boolean;
  username: string | null;
  subredditName: string;
};

export const NEWS_SOURCES: readonly NewsSource[] = [
  {
    id: 'newsdata-en',
    name: 'Algeria News Wire (English)',
    shortName: 'Algeria EN',
    language: 'en',
    format: 'newsdata-json',
    feedUrl: 'https://newsdata.io/api/1/latest?country=dz&language=en',
    siteUrl: 'https://newsdata.io',
    description: 'English Algeria headlines via NewsData.io API',
    isOfficialWire: true,
    defaultEnabled: true,
  },
  {
    id: 'newsdata-ar',
    name: 'Algeria News Wire (Arabic)',
    shortName: 'Algeria AR',
    language: 'ar',
    format: 'newsdata-json',
    feedUrl: 'https://newsdata.io/api/1/latest?country=dz&language=ar',
    siteUrl: 'https://newsdata.io',
    description: 'Arabic Algeria headlines via NewsData.io API',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'newsdata-fr',
    name: 'Algeria News Wire (French)',
    shortName: 'Algeria FR',
    language: 'fr',
    format: 'newsdata-json',
    feedUrl: 'https://newsdata.io/api/1/latest?country=dz&language=fr',
    siteUrl: 'https://newsdata.io',
    description: 'French Algeria headlines via NewsData.io API',
    isOfficialWire: false,
    defaultEnabled: true,
  },
];

export const DEFAULT_MOD_CONFIG: ModConfig = {
  enabledSources: {
    'newsdata-en': true,
    'newsdata-ar': true,
    'newsdata-fr': true,
  },
  blockedKeywords: [],
  autoDigestEnabled: false,
  autoDigestMaxItems: 8,
  autoDigestIncludeArFr: true,
  autoDigestFlairText: 'National News',
};

export const LANGUAGE_ORDER: readonly NewsLanguage[] = ['en', 'ar', 'fr'];
