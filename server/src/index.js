// Starts the server. Not used on Vercel, which calls the app through api/index.mjs.
import app from './app.js';

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
