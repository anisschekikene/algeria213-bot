export type NewsLanguage = 'en' | 'ar' | 'fr' | 'tz';

export type NewsCategory =
  | 'national'
  | 'economy'
  | 'diplomacy'
  | 'tech'
  | 'culture'
  | 'sports';

export type NewsSourceId =
  | 'aps-en'
  | 'allafrica-dz'
  | 'elkhabar'
  | 'echorouk'
  | 'tsa'
  | 'lesoir'
  | 'aps-tz';

export type NewsSourceFormat = 'aps-html' | 'rss';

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
  username: string | null;
  subredditName: string;
};

export const NEWS_SOURCES: readonly NewsSource[] = [
  {
    id: 'aps-en',
    name: 'Algeria Press Service (APS)',
    shortName: 'APS',
    language: 'en',
    format: 'aps-html',
    feedUrl: 'https://www.aps.dz/en',
    siteUrl: 'https://www.aps.dz/en',
    description: 'Official national news agency in English',
    isOfficialWire: true,
    defaultEnabled: true,
  },
  {
    id: 'allafrica-dz',
    name: 'AllAfrica Algeria Wire',
    shortName: 'AllAfrica',
    language: 'en',
    format: 'rss',
    feedUrl: 'https://allafrica.com/tools/headlines/rdf/algeria/headlines.rdf',
    siteUrl: 'https://allafrica.com/algeria/',
    description: 'English Algeria dispatches (APS syndication & regional reports)',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'elkhabar',
    name: 'El Khabar',
    shortName: 'El Khabar',
    language: 'ar',
    format: 'rss',
    feedUrl: 'https://www.elkhabar.com/feed/',
    siteUrl: 'https://www.elkhabar.com',
    description: 'Established national Arabic daily',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'echorouk',
    name: 'Echorouk Online',
    shortName: 'Echorouk',
    language: 'ar',
    format: 'rss',
    feedUrl: 'https://www.echoroukonline.com/feed/',
    siteUrl: 'https://www.echoroukonline.com',
    description: 'Major Algerian Arabic news portal',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'tsa',
    name: 'TSA (Tout sur l Algerie)',
    shortName: 'TSA',
    language: 'fr',
    format: 'rss',
    feedUrl: 'https://www.tsa-algerie.com/feed/',
    siteUrl: 'https://www.tsa-algerie.com',
    description: 'Algerian francophone national and economic news',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'lesoir',
    name: 'Le Soir d Algerie',
    shortName: 'Le Soir',
    language: 'fr',
    format: 'rss',
    feedUrl: 'https://www.lesoirdalgerie.com/feed/',
    siteUrl: 'https://www.lesoirdalgerie.com',
    description: 'Established Algerian francophone daily newspaper',
    isOfficialWire: false,
    defaultEnabled: true,
  },
  {
    id: 'aps-tz',
    name: 'Algeria Press Service (Tamazight)',
    shortName: 'APS Tamazight',
    language: 'tz',
    format: 'aps-html',
    feedUrl: 'https://www.aps.dz/tamazight-tal',
    siteUrl: 'https://www.aps.dz/tamazight-tal',
    description: 'Official national news agency in Tamazight (Latin script)',
    isOfficialWire: true,
    defaultEnabled: true,
  },
];

export const DEFAULT_MOD_CONFIG: ModConfig = {
  enabledSources: {
    'aps-en': true,
    'allafrica-dz': true,
    elkhabar: true,
    echorouk: true,
    tsa: true,
    lesoir: true,
    'aps-tz': true,
  },
  blockedKeywords: [],
  autoDigestEnabled: false,
  autoDigestMaxItems: 8,
  autoDigestIncludeArFr: true,
  autoDigestFlairText: 'National News',
};

export const LANGUAGE_ORDER: readonly NewsLanguage[] = ['en', 'ar', 'fr', 'tz'];
