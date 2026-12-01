import { Router } from 'express';
import { analyzePosts, describeAiError, isAiConfigured } from '../ai/analyzePosts.js';

const router = Router();

const MAX_POSTS = 100;
const MAX_TEXT_LENGTH = 3000;

// Keep only the fields the AI needs, and reject anything malformed.
function parsePosts(body) {
  const posts = body?.posts;
  if (!Array.isArray(posts) || posts.length === 0) {
    return { error: 'posts must be a non-empty array' };
  }
  if (posts.length > MAX_POSTS) {
    return { error: `Analyze at most ${MAX_POSTS} posts at a time` };
  }

  const cleaned = [];
  for (const post of posts) {
    if (typeof post?.id !== 'string' || typeof post?.text !== 'string') {
      return { error: 'Each post needs a string id and text' };
    }
    cleaned.push({
      id: post.id,
      text: post.text.slice(0, MAX_TEXT_LENGTH),
      authorName: post.author?.name ?? 'unknown',
      createdAt: post.createdAt ?? '',
    });
  }
  return { posts: cleaned };
}

// POST /api/analyze  { "posts": [ ...posts from /api/search ] }
router.post('/', async (req, res) => {
  if (!isAiConfigured()) {
    return res.status(503).json({ error: 'AI is not configured: set GROQ_API_KEY on the server.' });
  }

  const { posts, error } = parsePosts(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const { results, failedIds, firstError } = await analyzePosts(posts);

  if (results.length === 0) {
    const { status, message } = describeAiError(firstError);
    return res.status(status).json({ error: message });
  }

  res.json({ results, failedIds });
});

export default router;
