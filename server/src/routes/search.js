import { Router } from 'express';
import { searchBluesky } from '../sources/bluesky.js';

const router = Router();

const MAX_KEYWORDS = 10;
const MAX_KEYWORD_LENGTH = 100;

// Check the request body and return a clean list of keywords,
// or an error message if something is wrong.
function parseKeywords(body) {
  const keywords = body?.keywords;
  if (!Array.isArray(keywords)) {
    return { error: 'keywords must be an array of strings' };
  }

  const cleaned = [...new Set(
    keywords
      .filter((k) => typeof k === 'string')
      .map((k) => k.trim())
      .filter((k) => k.length > 0),
  )];

  if (cleaned.length === 0) {
    return { error: 'Enter at least one keyword or hashtag' };
  }
  if (cleaned.length > MAX_KEYWORDS) {
    return { error: `Use at most ${MAX_KEYWORDS} keywords` };
  }
  if (cleaned.some((k) => k.length > MAX_KEYWORD_LENGTH)) {
    return { error: `Each keyword must be under ${MAX_KEYWORD_LENGTH} characters` };
  }
  return { keywords: cleaned };
}

// POST /api/search  { "keywords": ["new baby", "#firsthome"] }
router.post('/', async (req, res) => {
  const { keywords, error } = parseKeywords(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  // Search every keyword at the same time. allSettled means one failing
  // keyword doesn't throw away the results of the others.
  const results = await Promise.allSettled(keywords.map((k) => searchBluesky(k)));

  // Merge the results. The same post can match several keywords,
  // so we key posts by id and combine their matched keywords.
  const postsById = new Map();
  const errors = [];

  results.forEach((result, i) => {
    if (result.status === 'rejected') {
      errors.push({ keyword: keywords[i], message: result.reason.message });
      return;
    }
    for (const post of result.value) {
      const existing = postsById.get(post.id);
      if (existing) {
        existing.matchedKeywords.push(...post.matchedKeywords);
      } else {
        postsById.set(post.id, post);
      }
    }
  });

  // If every search failed, report it as an error instead of "no results".
  if (errors.length === keywords.length) {
    return res.status(502).json({ error: 'Could not reach Bluesky. Please try again.', errors });
  }

  // Newest first.
  const posts = [...postsById.values()].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );

  res.json({ posts, errors });
});

export default router;
