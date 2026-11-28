import { context, reddit } from '@devvit/web/server';

export const createPost = async () => {
  const subredditName = context.subredditName || 'Algeria_213';
  return await reddit.submitCustomPost({
    subredditName,
    title: `r/${subredditName} National News Wire (EN / AR / FR)`,
    textFallback: {
      text: `Interactive national news wire for r/${subredditName}. Open this post on Reddit or the mobile app to browse verified Algerian sources in English, Arabic, and French.`,
    },
  });
};
