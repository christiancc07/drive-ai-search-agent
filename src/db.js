import Database from 'better-sqlite3';

export const db = new Database('drive-index.sqlite');

db.exec(`
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  name TEXT,
  mimeType TEXT,
  thumbnailLink TEXT,
  webViewLink TEXT,
  webContentLink TEXT,
  description TEXT,
  tags TEXT,
  indexedAt TEXT
);
`);

export function upsertFile(file, analysis) {
  db.prepare(`
    INSERT INTO files (id, name, mimeType, thumbnailLink, webViewLink, webContentLink, description, tags, indexedAt)
    VALUES (@id, @name, @mimeType, @thumbnailLink, @webViewLink, @webContentLink, @description, @tags, @indexedAt)
    ON CONFLICT(id) DO UPDATE SET
      name=excluded.name,
      mimeType=excluded.mimeType,
      thumbnailLink=excluded.thumbnailLink,
      webViewLink=excluded.webViewLink,
      webContentLink=excluded.webContentLink,
      description=excluded.description,
      tags=excluded.tags,
      indexedAt=excluded.indexedAt
  `).run({
    id: file.id,
    name: file.name,
    mimeType: file.mimeType,
    thumbnailLink: file.thumbnailLink || '',
    webViewLink: file.webViewLink || '',
    webContentLink: file.webContentLink || '',
    description: analysis.description || '',
    tags: (analysis.tags || []).join(', '),
    indexedAt: new Date().toISOString()
  });
}

export function searchFiles(q) {
  const term = `%${q.toLowerCase()}%`;
  return db.prepare(`
    SELECT * FROM files
    WHERE lower(name) LIKE ? OR lower(description) LIKE ? OR lower(tags) LIKE ?
    ORDER BY indexedAt DESC
    LIMIT 100
  `).all(term, term, term);
}
