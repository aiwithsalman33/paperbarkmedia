import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Uploaded images are plain files in one folder: ./uploads on your computer, a Docker volume on the server.
// Their details (address, description, size) are rows in the PostgreSQL "Media" table.

export const uploadDir = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || './uploads');

/** Resolves a key inside the upload folder; refuses anything that escapes it. */
export function safePath(key: string) {
  const full = path.resolve(/* turbopackIgnore: true */ uploadDir(), key);
  if (!full.startsWith(uploadDir() + path.sep)) throw new Error('Invalid path');
  return full;
}

const keyOf = (url: string) => safePath(url.replace(/^\/uploads\//, ''));

export async function putFile(key: string, data: Buffer) {
  const file = safePath(key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return '/uploads/' + key;
}

export const getFile = (url: string) => readFile(keyOf(url));

export async function removeFile(url: string) {
  await unlink(keyOf(url)).catch(() => {});
}
