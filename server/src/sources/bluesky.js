// Bluesky search, using the official AT Protocol API.
// Docs: https://docs.bsky.app/docs/api/app-bsky-feed-search-posts
//
// Two modes:
// - No credentials: calls Bluesky's public AppView directly.
// - BLUESKY_HANDLE + BLUESKY_APP_PASSWORD set: logs in with an app password
//   and searches as that account. This is more reliable from cloud servers,
//   where unauthenticated requests are sometimes blocked.

const PUBLIC_API = 'https://api.bsky.app/xrpc';
const AUTH_API = 'https://bsky.social/xrpc';

// The login token, kept in memory so we don't log in on every search.
let accessToken = null;

function hasCredentials() {
  return Boolean(process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD);
}

async function login() {
  const res = await fetch(`${AUTH_API}/com.atproto.server.createSession`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: process.env.BLUESKY_HANDLE,
      password: process.env.BLUESKY_APP_PASSWORD,
    }),
  });
  if (!res.ok) {
    throw new Error(`Bluesky login failed (${res.status})`);
  }
  const data = await res.json();
  accessToken = data.accessJwt;
}

// Calls searchPosts and returns the raw JSON from Bluesky.
async function requestSearch(params, isRetry = false) {
  const url = new URL(`${hasCredentials() ? AUTH_API : PUBLIC_API}/app.bsky.feed.searchPosts`);
  url.search = new URLSearchParams(params).toString();

  const headers = {};
  if (hasCredentials()) {
    if (!accessToken) await login();
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(url, { headers });

  // The login token expires after a while: log in again and retry once.
  if (hasCredentials() && (res.status === 400 || res.status === 401) && !isRetry) {
    accessToken = null;
    return requestSearch(params, true);
  }
  if (!res.ok) {
    throw new Error(`Bluesky search failed (${res.status})`);
  }
  return res.json();
}

// A post URI looks like at://did:plc:abc/app.bsky.feed.post/3mykaf2r5cyu2.
// The last part (the "record key") is what goes in the bsky.app link.
function toPostUrl(post) {
  const recordKey = post.uri.split('/').pop();
  return `https://bsky.app/profile/${post.author.handle}/post/${recordKey}`;
}

// Turn Bluesky's response into the same shape we'll use for every platform,
// so the rest of the app doesn't need to know where a post came from.
function normalizePost(post, keyword) {
  return {
    id: post.uri,
    platform: 'bluesky',
    url: toPostUrl(post),
    text: post.record.text,
    createdAt: post.record.createdAt,
    isReply: Boolean(post.record.reply),
    author: {
      // The permanent id of the account. Handles can change, this can't.
      id: post.author.did,
      handle: post.author.handle,
      name: post.author.displayName || post.author.handle,
      avatar: post.author.avatar || null,
      profileUrl: `https://bsky.app/profile/${post.author.handle}`,
    },
    stats: {
      likes: post.likeCount ?? 0,
      replies: post.replyCount ?? 0,
    },
    matchedKeywords: [keyword],
  };
}

// Bluesky matches the words of a search anywhere in a post, so "lost my dad" also
// finds "My dad has lost his patient transport". Quotes ask for the exact phrase.
// Hashtags, single words and keywords the user already quoted stay as they are.
function toQuery(keyword) {
  const isPhrase = keyword.includes(' ') && !keyword.includes('#') && !keyword.includes('"');
  return isPhrase ? `"${keyword}"` : keyword;
}

// Some people ask Bluesky not to show their posts to logged-out visitors.
// We leave them out, because they didn't agree to be found by tools like this.
function allowsPublicView(post) {
  return !post.author.labels?.some((label) => label.val === '!no-unauthenticated');
}

/**
 * Search Bluesky for one keyword or hashtag.
 * @param {string} keyword e.g. "new baby" or "#firsthome"
 * @param {number} limit how many posts to return (Bluesky allows up to 100)
 */
export async function searchBluesky(keyword, limit = 25) {
  const data = await requestSearch({ q: toQuery(keyword), sort: 'latest', lang: 'en', limit: String(limit) });
  return data.posts.filter(allowsPublicView).map((post) => normalizePost(post, keyword));
}
