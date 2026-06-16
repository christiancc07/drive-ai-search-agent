import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { v4 as uuid } from 'uuid';

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args);
    let stderr = '';
    child.stderr.on('data', d => stderr += d.toString());
    child.on('close', code => code === 0 ? resolve() : reject(new Error(stderr || `${cmd} failed`)));
  });
}

export async function extractVideoFrames(videoBuffer) {
  const folder = path.join(os.tmpdir(), `drive-ai-${uuid()}`);
  await fs.mkdir(folder, { recursive: true });
  const input = path.join(folder, 'input.mp4');
  await fs.writeFile(input, videoBuffer);

  const interval = Number(process.env.FRAME_INTERVAL_SECONDS || 5);
  const maxFrames = Number(process.env.MAX_VIDEO_FRAMES || 8);
  const outputPattern = path.join(folder, 'frame-%03d.jpg');

  await run('ffmpeg', [
    '-i', input,
    '-vf', `fps=1/${interval},scale=512:-1`,
    '-frames:v', String(maxFrames),
    '-q:v', '4',
    outputPattern
  ]);

  const files = (await fs.readdir(folder)).filter(f => f.endsWith('.jpg')).sort();
  const frames = [];
  for (const file of files) {
    const p = path.join(folder, file);
    if (existsSync(p)) frames.push((await fs.readFile(p)).toString('base64'));
  }
  await fs.rm(folder, { recursive: true, force: true });
  return frames;
}
