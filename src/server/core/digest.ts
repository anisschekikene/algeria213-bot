import { context, reddit } from '@devvit/web/server';
import type {
  DigestHistoryEntry,
  ModConfig,
  NewsArticle,
} from '../../shared/news';
import {
  getModConfig,
  getStoredArticles,
  hasDigestBeenPostedForDate,
  isArticleBlocked,
  recordDigestPosted,
  syncNewsFeeds,
} from './newsStore';

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const getAlgeriaDateParts = (
  date: Date = new Date()
): { dateKey: string; label: string } => {
  // Algeria uses CET (UTC+1) year-round
  const dzTime = new Date(date.getTime() + 60 * 60 * 1000);
  const year = dzTime.getUTCFullYear();
  const monthIdx = dzTime.getUTCMonth();
  const day = dzTime.getUTCDate();
  const dateKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const label = `${MONTH_NAMES[monthIdx]} ${day}, ${year}`;
  return { dateKey, label };
};

const formatShortDate = (iso: string): string => {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const d = new Date(ms + 60 * 60 * 1000);
  return `${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

const cleanHeadlineForMarkdown = (text: string): string => {
  return text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .trim();
};

export const buildDigestPostContent = (
  articles: NewsArticle[],
  config: ModConfig,
  subredditName: string,
  dateLabel: string
): { title: string; body: string; articleCount: number } => {
  const filtered = articles.filter(
    (article) =>
      config.enabledSources[article.sourceId] &&
      !isArticleBlocked(article, config.blockedKeywords)
  );

  const enArticles = filtered
    .filter((article) => article.language === 'en')
    .slice(0, config.autoDigestMaxItems);

  const arArticles = config.autoDigestIncludeArFr
    ? filtered.filter((article) => article.language === 'ar').slice(0, 3)
    : [];

  const frArticles = config.autoDigestIncludeArFr
    ? filtered.filter((article) => article.language === 'fr').slice(0, 3)
    : [];

  const tzArticles = config.autoDigestIncludeArFr
    ? filtered.filter((article) => article.language === 'tz').slice(0, 2)
    : [];

  const title = `r/${subredditName} National News Roundup - ${dateLabel}`;

  const lines: string[] = [
    `Roundup of local Algerian news from verified wires for r/${subredditName}.`,
    '',
  ];

  if (enArticles.length > 0) {
    lines.push('## Top Stories (English)');
    lines.push('');
    for (const item of enArticles) {
      const headline = cleanHeadlineForMarkdown(item.title);
      const shortDate = formatShortDate(item.publishedAt);
      const meta = shortDate
        ? `${item.sourceName}, ${shortDate}`
        : item.sourceName;
      lines.push(`- [${headline}](${item.url}) (${meta})`);
    }
    lines.push('');
  }

  if (arArticles.length > 0 || frArticles.length > 0 || tzArticles.length > 0) {
    lines.push('## Arabic, French & Tamazight Wire Highlights');
    lines.push('');
    for (const item of arArticles) {
      const headline = cleanHeadlineForMarkdown(item.title);
      lines.push(`- [AR | ${item.sourceName}] [${headline}](${item.url})`);
    }
    for (const item of frArticles) {
      const headline = cleanHeadlineForMarkdown(item.title);
      lines.push(`- [FR | ${item.sourceName}] [${headline}](${item.url})`);
    }
    for (const item of tzArticles) {
      const headline = cleanHeadlineForMarkdown(item.title);
      lines.push(`- [TZ | ${item.sourceName}] [${headline}](${item.url})`);
    }
    lines.push('');
  }

  lines.push(
    'Open the pinned News Wire post in the subreddit to filter by English, Arabic, French, Tamazight, or topic.'
  );

  return {
    title,
    body: lines.join('\n'),
    articleCount:
      enArticles.length +
      arArticles.length +
      frArticles.length +
      tzArticles.length,
  };
};

const resolveFlairId = async (
  subredditName: string,
  flairText: string
): Promise<string | undefined> => {
  const target = flairText.trim().toLowerCase();
  if (!target) return undefined;
  try {
    const templates = await reddit.getPostFlairTemplates(subredditName);
    const exact = templates.find(
      (template) => template.text.trim().toLowerCase() === target
    );
    if (exact) return exact.id;
    const partial = templates.find((template) =>
      template.text.trim().toLowerCase().includes('news')
    );
    return partial?.id;
  } catch {
    return undefined;
  }
};

export const publishDailyDigest = async (options?: {
  force?: boolean;
}): Promise<
  | { posted: true; entry: DigestHistoryEntry }
  | { posted: false; reason: string }
> => {
  const force = options?.force ?? false;
  const config = await getModConfig();

  if (!force && !config.autoDigestEnabled) {
    return { posted: false, reason: 'Auto-digest is disabled.' };
  }

  const { dateKey, label } = getAlgeriaDateParts();
  if (!force && (await hasDigestBeenPostedForDate(dateKey))) {
    return {
      posted: false,
      reason: `Digest already posted for ${dateKey}.`,
    };
  }

  let articles = await getStoredArticles();
  if (articles.length === 0) {
    const synced = await syncNewsFeeds();
    articles = synced.articles;
  }

  const subredditName = context.subredditName || 'Algeria_213';
  const digest = buildDigestPostContent(articles, config, subredditName, label);

  if (digest.articleCount === 0) {
    return {
      posted: false,
      reason: 'No eligible articles available for the digest.',
    };
  }

  const flairId = await resolveFlairId(
    subredditName,
    config.autoDigestFlairText
  );

  const post = await reddit.submitPost({
    subredditName,
    title: digest.title,
    text: digest.body,
    runAs: 'APP',
    ...(flairId
      ? {
          flairId,
          flairText: config.autoDigestFlairText.trim() || undefined,
        }
      : {}),
  });

  const entry: DigestHistoryEntry = {
    dateKey,
    postId: post.id,
    postUrl: `https://www.reddit.com/r/${subredditName}/comments/${post.id.replace(/^t3_/, '')}`,
    title: digest.title,
    createdAt: new Date().toISOString(),
    articleCount: digest.articleCount,
  };

  await recordDigestPosted(entry);
  return { posted: true, entry };
};
