import type {
  NewsArticle,
  NewsCategory,
  NewsSource,
} from '../../shared/news';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: '-',
  mdash: '-',
  hellip: '...',
  laquo: '"',
  raquo: '"',
};

export const decodeHtmlEntities = (input: string): string => {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_match, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isNaN(code) ? '' : String.fromCodePoint(code);
    })
    .replace(/&#(\d+);/g, (_match, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isNaN(code) ? '' : String.fromCodePoint(code);
    })
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => {
      return NAMED_ENTITIES[name.toLowerCase()] ?? match;
    });
};

export const stripHtmlTags = (input: string): string => {
  return decodeHtmlEntities(input)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
};

export const truncateText = (input: string, maxLength: number): string => {
  if (input.length <= maxLength) return input;
  const sliced = input.slice(0, maxLength - 3).trimEnd();
  return `${sliced}...`;
};

export const normalizeArticleUrl = (rawUrl: string): string => {
  try {
    const parsed = new URL(rawUrl.trim());
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
    ];
    for (const param of trackingParams) {
      parsed.searchParams.delete(param);
    }
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
};

export const createArticleId = (url: string): string => {
  let hash = 2166136261;
  for (let i = 0; i < url.length; i++) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `art_${(hash >>> 0).toString(36)}`;
};

const ENGLISH_MONTHS: Record<string, string> = {
  january: '01',
  february: '02',
  march: '03',
  april: '04',
  may: '05',
  june: '06',
  july: '07',
  august: '08',
  september: '09',
  october: '10',
  november: '11',
  december: '12',
};

const TAMAZIGHT_MONTHS: Record<string, string> = {
  yennayer: '01',
  furar: '02',
  'fuṛaṛ': '02',
  'meɣres': '03',
  meghres: '03',
  yebrir: '04',
  ibrir: '04',
  mayyu: '05',
  maggu: '05',
  yunyu: '06',
  yulyu: '07',
  'ɣuct': '08',
  ghuct: '08',
  ctember: '09',
  'ctembeṛ': '09',
  tuber: '10',
  'tubeṛ': '10',
  wamber: '11',
  'wambeṛ': '11',
  dujember: '12',
  'dujembeṛ': '12',
};

export const parseFlexibleDate = (
  raw: string | undefined,
  fallbackIso: string
): string => {
  if (!raw) return fallbackIso;
  const cleaned = stripHtmlTags(raw);
  if (!cleaned) return fallbackIso;

  // Format used by El Khabar and Le Soir: "21:55 | 27-11-2026"
  const pipeMatch = /^(\d{1,2}):(\d{2})\s*\|\s*(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(
    cleaned
  );
  if (pipeMatch) {
    const hour = pipeMatch[1]!.padStart(2, '0');
    const minute = pipeMatch[2]!.padStart(2, '0');
    const day = pipeMatch[3]!.padStart(2, '0');
    const month = pipeMatch[4]!.padStart(2, '0');
    const year = pipeMatch[5]!;
    const iso = `${year}-${month}-${day}T${hour}:${minute}:00+01:00`;
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString();
    }
  }

  // Format used by APS English: "Wednesday, November 25, 2026"
  const apsDateMatch =
    /(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)?,?\s*(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2}),\s*(\d{4})/i.exec(
      cleaned
    );
  if (apsDateMatch) {
    const month = ENGLISH_MONTHS[apsDateMatch[1]!.toLowerCase()];
    const day = apsDateMatch[2]!.padStart(2, '0');
    const year = apsDateMatch[3]!;
    if (month) {
      const iso = `${year}-${month}-${day}T12:00:00+01:00`;
      const parsed = Date.parse(iso);
      if (!Number.isNaN(parsed)) {
        return new Date(parsed).toISOString();
      }
    }
  }

  // Format used by APS Tamazight: "Akras 25 Wamber 2026"
  const tzDateMatch =
    /(?:[a-z]+\s+)?(\d{1,2})\s+([a-zɣṛ]+)\s+(\d{4})/i.exec(cleaned);
  if (tzDateMatch) {
    const day = tzDateMatch[1]!.padStart(2, '0');
    const month = TAMAZIGHT_MONTHS[tzDateMatch[2]!.toLowerCase()];
    const year = tzDateMatch[3]!;
    if (month) {
      const iso = `${year}-${month}-${day}T12:00:00+01:00`;
      const parsed = Date.parse(iso);
      if (!Number.isNaN(parsed)) {
        return new Date(parsed).toISOString();
      }
    }
  }

  const parsedMs = Date.parse(cleaned);
  if (!Number.isNaN(parsedMs)) {
    return new Date(parsedMs).toISOString();
  }

  return fallbackIso;
};

export const inferCategory = (
  url: string,
  title: string,
  rawCategories: string[] = []
): NewsCategory => {
  const haystack = `${url} ${title} ${rawCategories.join(' ')}`.toLowerCase();

  if (
    /sport|football|soccer|\bcaf\b|\bcan\b|\bfaf\b|mc alger|\busma\b|\bjsk\b|\bcrb\b|\bess\b|coupe|\bmatch\b|addal|رياضة|كرة|الخضر|مولودية|وفاق|شبيبة/.test(
      haystack
    )
  ) {
    return 'sports';
  }
  if (
    /econom|financ|business|sonatrach|energy|gas|oil|mining|port|bank|dinar|trade|invest|agricult|tadamsa|inaɣzen|اقتصاد|طاقة|سوناطراك|بنك|استثمار|تجارة|فلاحة|مالية/.test(
      haystack
    )
  ) {
    return 'economy';
  }
  if (
    /diplom|foreign|attaf|un\b|african union|ambassador|summit|treaty|bilateral|monde|international|amadal|دبلوماس|خارجية|سفير|قمة|أمم|دولي/.test(
      haystack
    )
  ) {
    return 'diplomacy';
  }
  if (
    /tech|digital|egdi|startup|telecom|ai\b|cyber|science|space|internet|taɣwalt|تكنولوج|رقمن|اتصالات|انترنت|ذكاء/.test(
      haystack
    )
  ) {
    return 'tech';
  }
  if (
    /cultur|cinema|film|book|heritage|music|festival|museum|art|idles|ثقاف|سينما|فيلم|تراث|مهرجان|كتاب|فن/.test(
      haystack
    )
  ) {
    return 'culture';
  }
  return 'national';
};

export const parseNewsDataPayload = (
  payload: unknown,
  source: NewsSource,
  nowIso: string = new Date().toISOString()
): NewsArticle[] => {
  if (!payload || typeof payload !== 'object') return [];
  const obj = payload as {
    status?: unknown;
    results?: unknown;
  };
  if (obj.status !== 'success' || !Array.isArray(obj.results)) return [];

  const items: NewsArticle[] = [];
  const seenUrls = new Set<string>();

  for (const raw of obj.results) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as {
      title?: unknown;
      link?: unknown;
      description?: unknown;
      pubDate?: unknown;
      source_name?: unknown;
      source_id?: unknown;
      category?: unknown;
    };

    const title =
      typeof rec.title === 'string' ? stripHtmlTags(rec.title) : '';
    const rawLink = typeof rec.link === 'string' ? rec.link : '';
    const url = normalizeArticleUrl(rawLink);
    if (!title || !url.startsWith('http') || seenUrls.has(url)) continue;

    seenUrls.add(url);
    const sourceLabel =
      typeof rec.source_name === 'string' && rec.source_name.trim()
        ? stripHtmlTags(rec.source_name)
        : typeof rec.source_id === 'string' && rec.source_id.trim()
          ? stripHtmlTags(rec.source_id)
          : source.shortName;

    const rawCategories = Array.isArray(rec.category)
      ? rec.category.filter((c): c is string => typeof c === 'string')
      : [];

    const summary =
      typeof rec.description === 'string'
        ? truncateText(stripHtmlTags(rec.description), 180)
        : '';

    const pubRaw = typeof rec.pubDate === 'string' ? rec.pubDate : undefined;

    items.push({
      id: createArticleId(url),
      title,
      url,
      sourceId: source.id,
      sourceName: sourceLabel,
      language: source.language,
      category: inferCategory(url, title, rawCategories),
      publishedAt: parseFlexibleDate(pubRaw, nowIso),
      summary,
      isOfficialWire: /aps|algerie presse|algeria press/i.test(sourceLabel),
    });
  }

  return items;
};
