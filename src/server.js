import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAuthUrl, exchangeCode, oauthClientFromSession, listMedia, downloadFile } from './drive.js';
import { analyzeImages } from './vision.js';
import { extractVideoFrames } from './video.js';
import { upsertFile, searchFiles } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false }
}));
app.use(express.static(path.join(__dirname, 'public')));

function requireAuth(req, res, next) {
  if (!req.session.tokens) return res.status(401).json({ error: 'Not connected to Google Drive' });
  next();
}

app.get('/auth/google', (req, res) => res.redirect(getAuthUrl()));

app.get('/auth/google/callback', async (req, res) => {
  try {
    req.session.tokens = await exchangeCode(req.query.code);
    res.redirect('/');
  } catch (e) {
    res.status(500).send(e.message);
  }
});

app.get('/api/me', (req, res) => res.json({ connected: Boolean(req.session.tokens) }));

app.post('/api/index', requireAuth, async (req, res) => {
  const auth = oauthClientFromSession(req.session);
  let pageToken;
  let indexed = 0;
  let skipped = 0;
  const errors = [];

  try {
    do {
      const data = await listMedia(auth, pageToken);
      pageToken = data.nextPageToken;

      for (const file of data.files || []) {
        try {
          const buf = await downloadFile(auth, file.id);
          let images = [];

          if (file.mimeType.startsWith('image/')) {
            images = [buf.toString('base64')];
          } else if (file.mimeType.startsWith('video/')) {
            images = await extractVideoFrames(buf);
          }

          if (!images.length) { skipped++; continue; }
          const analysis = await analyzeImages(images, file.name);
          upsertFile(file, analysis);
          indexed++;
        } catch (e) {
          errors.push({ file: file.name, error: e.message.slice(0, 200) });
        }
      }
    } while (pageToken && indexed < 200); // safety limit for prototype

    res.json({ indexed, skipped, errors });
  } catch (e) {
    res.status(500).json({ error: e.message, indexed, skipped, errors });
  }
});

app.get('/api/search', requireAuth, (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json([]);
  res.json(searchFiles(q));
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Drive AI Search Agent running on http://localhost:${port}`));
