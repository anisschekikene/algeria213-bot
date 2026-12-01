import { describe, expect, it } from 'vitest';
import { NEWS_SOURCES } from '../../shared/news';
import { parseFlexibleDate, parseNewsDataPayload } from './parsers';

describe('parseFlexibleDate', () => {
  it('parses ISO and SQL-style NewsData timestamps', () => {
    const iso = parseFlexibleDate(
      '2026-12-01 14:30:00',
      '2026-01-01T00:00:00Z'
    );
    expect(iso.startsWith('2026-12-01')).toBe(true);
  });
});

describe('parseNewsDataPayload', () => {
  it('extracts and normalizes Algeria articles from NewsData.io JSON', () => {
    const enSource = NEWS_SOURCES.find((s) => s.id === 'newsdata-en')!;
    const payload = {
      status: 'success',
      results: [
        {
          title: 'Sonatrach signs clean energy deal in Algiers',
          link: 'https://www.aps.dz/en/economy/deal-123/?utm_source=newsdata',
          description: 'New solar and gas partnership announced in Algiers.',
          pubDate: '2026-12-01 10:00:00',
          source_name: 'Algeria Press Service',
          category: ['business'],
        },
        {
          title: 'Duplicate link should be skipped',
          link: 'https://www.aps.dz/en/economy/deal-123/',
          description: 'Duplicate',
          pubDate: '2026-12-01 10:05:00',
          source_name: 'Algeria Press Service',
        },
      ],
    };

    const items = parseNewsDataPayload(payload, enSource);
    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe('https://www.aps.dz/en/economy/deal-123');
    expect(items[0]?.language).toBe('en');
    expect(items[0]?.category).toBe('economy');
    expect(items[0]?.isOfficialWire).toBe(true);
    expect(items[0]?.sourceName).toBe('Algeria Press Service');
  });
});
