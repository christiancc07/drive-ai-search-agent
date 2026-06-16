import { google } from 'googleapis';

export function oauthClientFromSession(session) {
  const client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
  if (session.tokens) client.setCredentials(session.tokens);
  return client;
}

export function getAuthUrl() {
  const client = oauthClientFromSession({});
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/drive.metadata.readonly',
      'https://www.googleapis.com/auth/drive.readonly'
    ]
  });
}

export async function exchangeCode(code) {
  const client = oauthClientFromSession({});
  const { tokens } = await client.getToken(code);
  return tokens;
}

export async function listMedia(auth, pageToken) {
  const drive = google.drive({ version: 'v3', auth });
  const res = await drive.files.list({
    q: "trashed=false and (mimeType contains 'image/' or mimeType contains 'video/')",
    fields: 'nextPageToken, files(id,name,mimeType,thumbnailLink,webViewLink,webContentLink,size,modifiedTime)',
    pageSize: 25,
    pageToken
  });
  return res.data;
}

export async function downloadFile(auth, fileId) {
  const drive = google.drive({ version: 'v3', auth });
  const res = await drive.files.get({ fileId, alt: 'media' }, { responseType: 'arraybuffer' });
  return Buffer.from(res.data);
}
