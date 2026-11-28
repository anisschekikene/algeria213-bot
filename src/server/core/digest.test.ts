import { describe, expect, it } from 'vitest';
import { DEFAULT_MOD_CONFIG, type NewsArticle } from '../../shared/news';
import { buildDigestPostContent, getAlgeriaDateParts } from './digest';

describe('digest formatting', () => {
  it('formats Algeria UTC+1 date parts cleanly', () => {
    const parts = getAlgeriaDateParts(new Date('2026-11-27T23:30:00Z'));
    expect(parts.dateKey).toBe('2026-11-28');
    expect(parts.label).toBe('Nov 28, 2026');
  });

  it('produces clean Markdown without em dashes or en dashes', () => {
    const articles: NewsArticle[] = [
      {
        id: '1',
        title: 'Algeria expands renewable energy grid — official report',
        url: 'https://www.aps.dz/en/economy/test-1',
        sourceId: 'aps-en',
        sourceName: 'APS',
        language: 'en',
        category: 'economy',
        publishedAt: '2026-11-27T14:00:00.000Z',
        summary: 'Official wire report.',
        isOfficialWire: true,
      },
      {
        id: '2',
        title: 'الجزائر تعلن عن خط جديد للسكك الحديدية',
        url: 'https://www.elkhabar.com/test-2',
        sourceId: 'elkhabar',
        sourceName: 'El Khabar',
        language: 'ar',
        category: 'national',
        publishedAt: '2026-11-27T13:00:00.000Z',
        summary: 'تفاصيل',
        isOfficialWire: false,
      },
      {
        id: '3',
        title: 'Hydrocarbures: nouveaux accords de partenariat',
        url: 'https://www.tsa-algerie.com/test-3',
        sourceId: 'tsa',
        sourceName: 'TSA',
        language: 'fr',
        category: 'economy',
        publishedAt: '2026-11-27T12:00:00.000Z',
        summary: 'Details',
        isOfficialWire: false,
      },
    ];

    const digest = buildDigestPostContent(
      articles,
      DEFAULT_MOD_CONFIG,
      'Algeria_213',
      'Nov 28, 2026'
    );

    expect(digest.title).toBe(
      'r/Algeria_213 National News Roundup - Nov 28, 2026'
    );
    expect(digest.articleCount).toBe(3);
    expect(digest.body).toContain('## Top Stories (English)');
    expect(digest.body).toContain(
      '## Arabic, French & Tamazight Wire Highlights'
    );
    expect(digest.body).not.toMatch(/[\u2013\u2014]/);
    expect(digest.title).not.toMatch(/[\u2013\u2014]/);
  });
});
