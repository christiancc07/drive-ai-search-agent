# Drive AI Search Agent

A small web app that connects to your Google Drive, indexes images/videos with AI vision, and lets you search natural keywords like `banana`, `car`, `person`, `beach`, etc. Results show a thumbnail plus Google Drive view/download links.

## What it does
- Google OAuth login
- Lists image/video files from your Google Drive
- Uses Google Drive thumbnails for UI
- Downloads images and video frames temporarily for AI analysis
- Extracts frames from videos with ffmpeg
- Stores searchable tags/descriptions in SQLite
- Search page returns matching files with thumbnail, view link, and download link

## Requirements
- Node.js 20+
- ffmpeg installed on the machine/server
- Google Cloud project with Google Drive API enabled
- OAuth 2.0 Web Client credentials
- OpenAI API key

## Google Cloud setup
1. Go to Google Cloud Console.
2. Create/select a project.
3. Enable **Google Drive API**.
4. Configure OAuth consent screen.
5. Create OAuth Client ID, type **Web application**.
6. Add redirect URI:
   - Local: `http://localhost:3000/auth/google/callback`
   - Production: `https://YOUR_DOMAIN.com/auth/google/callback`
7. Copy client ID and secret into `.env`.

## Local setup
```bash
npm install
cp .env.example .env
# edit .env
npm run dev
```

Open: http://localhost:3000

## How to use
1. Click **Connect Google Drive**.
2. Click **Index Drive Media**.
3. Wait for your files to index.
4. Search something like `banana`.
5. Click View or Download.

## Notes
- First indexing can cost money because images/frames are sent to the AI model.
- For videos, this prototype samples frames every few seconds, limited by `MAX_VIDEO_FRAMES`.
- For better production search, replace SQLite LIKE search with embeddings/vector search.
- For private Drive files, download links may require you to be signed into the correct Google account.
