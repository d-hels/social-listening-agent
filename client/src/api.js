// All calls from the React app to our Express server live here.

async function post(path, body) {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json()
  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong')
    error.status = res.status
    throw error
  }
  return data
}

export const searchPosts = (keywords) => post('/api/search', { keywords })
export const analyzePosts = (posts) => post('/api/analyze', { posts })
