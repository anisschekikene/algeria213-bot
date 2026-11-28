import { afterEach, describe, expect, it, vi } from 'vitest';

let requestExpandedModeMock: ReturnType<typeof vi.fn>;
let navigateToMock: ReturnType<typeof vi.fn>;

vi.mock('@devvit/web/client', () => {
  requestExpandedModeMock = vi.fn();
  navigateToMock = vi.fn();

  return {
    navigateTo: navigateToMock,
    context: {
      username: 'test-user',
    },
    requestExpandedMode: requestExpandedModeMock,
  };
});

vi.mock('./trpc', () => ({
  trpc: {
    news: {
      getHubState: {
        query: vi.fn().mockResolvedValue({
          articles: [
            {
              id: 'art_1',
              title: 'Algeria records growth in digital public services',
              url: 'https://www.aps.dz/en/algeria/national-news/test',
              sourceId: 'aps-en',
              sourceName: 'APS',
              language: 'en',
              category: 'national',
              publishedAt: new Date().toISOString(),
              summary: 'Official wire report.',
              isOfficialWire: true,
            },
          ],
          config: {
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
          },
          statuses: {},
          lastSyncAt: new Date().toISOString(),
          digestHistory: [],
          isModerator: false,
          username: 'test-user',
          subredditName: 'Algeria_213',
        }),
      },
    },
  },
}));

afterEach(() => {
  requestExpandedModeMock?.mockReset();
  navigateToMock?.mockReset();
});

describe('Splash', () => {
  it('renders English headline and navigates to r/Algeria_213 footer link', async () => {
    document.body.innerHTML = '<div id="root"></div>';

    await import('./splash');
    await new Promise((r) => setTimeout(r, 10));

    const subButton = Array.from(document.querySelectorAll('button')).find(
      (b) => (b.textContent ?? '').trim() === 'r/Algeria_213'
    );
    expect(subButton).toBeTruthy();

    subButton!.click();
    expect(navigateToMock).toHaveBeenCalledWith(
      'https://www.reddit.com/r/Algeria_213'
    );

    const openWireButton = Array.from(document.querySelectorAll('button')).find(
      (b) => /Open Full News Wire/i.test(b.textContent ?? '')
    );
    expect(openWireButton).toBeTruthy();
    openWireButton!.click();
    expect(requestExpandedModeMock).toHaveBeenCalledTimes(1);
  });
});
