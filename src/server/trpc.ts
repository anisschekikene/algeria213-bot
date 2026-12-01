import { TRPCError, initTRPC } from '@trpc/server';
import { z } from 'zod';
import { transformer } from '../shared/transformer';
import { Context } from './context';
import { publishDailyDigest } from './core/digest';
import {
  checkIsCurrentUserModerator,
  getLastSyncAtMs,
  getModConfig,
  getNewsHubState,
  saveModConfig,
  saveNewsDataApiKey,
  syncNewsFeeds,
} from './core/newsStore';

const t = initTRPC.context<Context>().create({
  transformer,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const moderatorProcedure = publicProcedure.use(async ({ next }) => {
  const { isModerator } = await checkIsCurrentUserModerator();
  if (!isModerator) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Moderator permissions required.',
    });
  }
  return next();
});

const sourceIdSchema = z.enum(['newsdata-en', 'newsdata-ar', 'newsdata-fr']);

export const appRouter = t.router({
  news: t.router({
    getHubState: publicProcedure.query(async () => {
      return await getNewsHubState(true);
    }),
    refreshIfStale: publicProcedure.mutation(async () => {
      const lastMs = await getLastSyncAtMs();
      const current = await getNewsHubState(false);
      if (current.articles.length === 0 || Date.now() - lastMs > 2 * 60 * 1000) {
        await syncNewsFeeds();
      }
      return await getNewsHubState(false);
    }),
  }),
  mod: t.router({
    syncNow: moderatorProcedure.mutation(async () => {
      await syncNewsFeeds();
      return await getNewsHubState(false);
    }),
    setApiKey: moderatorProcedure
      .input(z.object({ apiKey: z.string().trim().min(6).max(200) }))
      .mutation(async ({ input }) => {
        await saveNewsDataApiKey(input.apiKey);
        await syncNewsFeeds();
        return await getNewsHubState(false);
      }),
    toggleSource: moderatorProcedure
      .input(
        z.object({
          sourceId: sourceIdSchema,
          enabled: z.boolean(),
        })
      )
      .mutation(async ({ input }) => {
        const config = await getModConfig();
        config.enabledSources[input.sourceId] = input.enabled;
        await saveModConfig(config);
        if (input.enabled) {
          await syncNewsFeeds();
        }
        return await getNewsHubState(false);
      }),
    addBlockedKeyword: moderatorProcedure
      .input(z.object({ keyword: z.string().trim().min(2).max(60) }))
      .mutation(async ({ input }) => {
        const config = await getModConfig();
        const normalized = input.keyword.toLowerCase();
        if (
          !config.blockedKeywords.some((k) => k.toLowerCase() === normalized)
        ) {
          config.blockedKeywords.push(input.keyword);
          await saveModConfig(config);
        }
        return await getNewsHubState(false);
      }),
    removeBlockedKeyword: moderatorProcedure
      .input(z.object({ keyword: z.string() }))
      .mutation(async ({ input }) => {
        const config = await getModConfig();
        const target = input.keyword.toLowerCase();
        config.blockedKeywords = config.blockedKeywords.filter(
          (k) => k.toLowerCase() !== target
        );
        await saveModConfig(config);
        return await getNewsHubState(false);
      }),
    updateDigestSettings: moderatorProcedure
      .input(
        z.object({
          autoDigestEnabled: z.boolean(),
          autoDigestMaxItems: z.number().int().min(3).max(15),
          autoDigestIncludeArFr: z.boolean(),
          autoDigestFlairText: z.string().trim().max(40),
        })
      )
      .mutation(async ({ input }) => {
        const config = await getModConfig();
        config.autoDigestEnabled = input.autoDigestEnabled;
        config.autoDigestMaxItems = input.autoDigestMaxItems;
        config.autoDigestIncludeArFr = input.autoDigestIncludeArFr;
        config.autoDigestFlairText = input.autoDigestFlairText;
        await saveModConfig(config);
        return await getNewsHubState(false);
      }),
    postDigestNow: moderatorProcedure.mutation(async () => {
      const result = await publishDailyDigest({ force: true });
      const hubState = await getNewsHubState(false);
      return { result, hubState };
    }),
  }),
});

export type AppRouter = typeof appRouter;
