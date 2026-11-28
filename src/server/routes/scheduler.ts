import { Hono } from 'hono';
import type { TaskResponse } from '@devvit/web/server';
import { publishDailyDigest } from '../core/digest';
import { syncNewsFeeds } from '../core/newsStore';

export const scheduler = new Hono();

scheduler.post('/sync-news', async (c) => {
  try {
    const result = await syncNewsFeeds();
    console.log(
      `Synced ${result.articles.length} articles at ${result.lastSyncAt}`
    );
    return c.json<TaskResponse>({}, 200);
  } catch (error) {
    console.error(`Scheduled news sync failed: ${error}`);
    return c.json<TaskResponse>({}, 500);
  }
});

scheduler.post('/daily-digest', async (c) => {
  try {
    await syncNewsFeeds();
    const outcome = await publishDailyDigest({ force: false });
    if (outcome.posted) {
      console.log(`Published daily digest post: ${outcome.entry.postId}`);
    } else {
      console.log(`Skipped daily digest: ${outcome.reason}`);
    }
    return c.json<TaskResponse>({}, 200);
  } catch (error) {
    console.error(`Scheduled daily digest failed: ${error}`);
    return c.json<TaskResponse>({}, 500);
  }
});
