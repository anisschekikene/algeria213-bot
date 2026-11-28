import { describe, expect, it } from 'vitest';
import { NEWS_SOURCES } from '../../shared/news';
import {
  parseApsEnglishHtml,
  parseFlexibleDate,
  parseRssFeed,
} from './parsers';

describe('parseFlexibleDate', () => {
  it('parses El Khabar and Le Soir custom pipe date format in UTC+1', () => {
    const iso = parseFlexibleDate('21:55 | 27-11-2026', '2026-01-01T00:00:00Z');
    expect(iso).toBe('2026-11-27T20:55:00.000Z');
  });

  it('parses APS English date format', () => {
    const iso = parseFlexibleDate(
      'Wednesday, November 25, 2026',
      '2026-01-01T00:00:00Z'
    );
    expect(iso.startsWith('2026-11-25')).toBe(true);
  });

  it('parses APS Tamazight date format', () => {
    const iso = parseFlexibleDate(
      'Akras 25 Wamber 2026',
      '2026-01-01T00:00:00Z'
    );
    expect(iso.startsWith('2026-11-25')).toBe(true);
  });
});

describe('parseRssFeed', () => {
  it('parses El Khabar Arabic RSS items and strips HTML', () => {
    const elkhabar = NEWS_SOURCES.find((s) => s.id === 'elkhabar')!;
    const xml = `<?xml version="1.0" encoding="UTF-8" ?>
      <rss version="2.0"><channel>
        <item>
          <title>الجزائر تطلق مشروعا جديدا للطاقة النظيفة</title>
          <description><![CDATA[<img src="https://example.com/a.jpg"> تفاصيل المشروع الوطني الجديد.]]></description>
          <link>https://www.elkhabar.com/economie/test-123/?utm_source=rss</link>
          <pubDate>20:48 | 27-11-2026</pubDate>
        </item>
      </channel></rss>`;

    const items = parseRssFeed(xml, elkhabar);
    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe('https://www.elkhabar.com/economie/test-123');
    expect(items[0]?.language).toBe('ar');
    expect(items[0]?.category).toBe('economy');
    expect(items[0]?.summary).toBe('تفاصيل المشروع الوطني الجديد.');
  });

  it('filters AllAfrica items to Algeria-related stories and marks APS syndication', () => {
    const allafrica = NEWS_SOURCES.find((s) => s.id === 'allafrica-dz')!;
    const xml = `<rss version="2.0"><channel>
      <item>
        <title><![CDATA[President Tebboune Chairs Working Session]]></title>
        <link>https://allafrica.com/stories/202611250118.html</link>
        <category><![CDATA[Algeria]]></category>
        <pubDate>Wed, 25 Nov 2026 05:24:29 GMT</pubDate>
        <description><![CDATA[[Algerie Presse Service] Algiers -- President chaired a working session.]]></description>
      </item>
      <item>
        <title><![CDATA[Unrelated Regional Stock Update]]></title>
        <link>https://allafrica.com/stories/202611250999.html</link>
        <category><![CDATA[East Africa]]></category>
        <pubDate>Wed, 25 Nov 2026 05:24:29 GMT</pubDate>
        <description><![CDATA[No mention here.]]></description>
      </item>
    </channel></rss>`;

    const items = parseRssFeed(xml, allafrica);
    expect(items).toHaveLength(1);
    expect(items[0]?.isOfficialWire).toBe(true);
    expect(items[0]?.sourceName).toBe('AllAfrica / APS');
    expect(items[0]?.summary).not.toContain('\u2014');
  });
});

describe('parseApsEnglishHtml', () => {
  it('extracts article links, titles, and dates from APS English HTML', () => {
    const aps = NEWS_SOURCES.find((s) => s.id === 'aps-en')!;
    const html = `
      <a href="/en/algeria/national-news">Index link</a>
      <a class="block h-full" href="/en/algeria/national-news/mww6sktr-government-meeting-reviews-transport">
        <div>
          <img alt="Government meeting reviews transport and forest restoration" />
          <p class="font-bold">Government meeting reviews transport and forest restoration</p>
          <p class="text-xs">Wednesday, November 25, 2026</p>
        </div>
      </a>
    `;

    const items = parseApsEnglishHtml(html, aps);
    expect(items).toHaveLength(1);
    expect(items[0]?.url).toBe(
      'https://www.aps.dz/en/algeria/national-news/mww6sktr-government-meeting-reviews-transport'
    );
    expect(items[0]?.title).toBe(
      'Government meeting reviews transport and forest restoration'
    );
    expect(items[0]?.isOfficialWire).toBe(true);
    expect(items[0]?.publishedAt.startsWith('2026-11-25')).toBe(true);
  });

  it('extracts article links, titles, and dates from APS Tamazight HTML', () => {
    const apsTz = NEWS_SOURCES.find((s) => s.id === 'aps-tz')!;
    const html = `
      <a href="/tamazight-tal/algerie/actualite-nationale/mww9u310-asekyed-n-yineskinen">
        <div>
          <img alt="Caption" />
          <p class="font-bold">Asekyed n yineskinen yerzan amesni d ulsezgi</p>
          <p class="text-xs">Akras 25 Wamber 2026</p>
        </div>
      </a>
    `;

    const items = parseApsEnglishHtml(html, apsTz);
    expect(items).toHaveLength(1);
    expect(items[0]?.language).toBe('tz');
    expect(items[0]?.url).toBe(
      'https://www.aps.dz/tamazight-tal/algerie/actualite-nationale/mww9u310-asekyed-n-yineskinen'
    );
    expect(items[0]?.title).toBe(
      'Asekyed n yineskinen yerzan amesni d ulsezgi'
    );
    expect(items[0]?.publishedAt.startsWith('2026-11-25')).toBe(true);
  });
});
