import express from 'express';
import searchRouter from './routes/search.js';
import analyzeRouter from './routes/analyze.js';

const app = express();

// Parse JSON request bodies (e.g. the keywords the user searches for).
// 1mb leaves room for sending up to 100 posts to /api/analyze.
app.use(express.json({ limit: '1mb' }));

// Health check: lets us (and the hosting platform) confirm the server is up.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Find posts that match the user's keywords.
app.use('/api/search', searchRouter);

// Classify posts and draft replies with AI.
app.use('/api/analyze', analyzeRouter);

// Anything unexpected (e.g. a broken request) ends up here.
// Express needs all four parameters to see this as an error handler.
app.use((error, req, res, next) => {
  console.error(error);
  const status = error.status ?? 500;
  res.status(status).json({ error: status < 500 ? 'Invalid request' : 'Something went wrong on the server. Please try again.' });
});

export default app;
