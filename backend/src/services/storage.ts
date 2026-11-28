import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

// Files live on local disk for this prototype. Swap these three functions
// for S3 / Cloudflare R2 calls in production — nothing else needs to change.
const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR ?? "./uploads");

function pathFor(key: string) {
  const full = resolve(join(UPLOAD_DIR, key));
  // Guard against path traversal: the resolved path must stay inside UPLOAD_DIR.
  if (!full.startsWith(UPLOAD_DIR)) throw new Error("Invalid storage key");
  return full;
}

export async function saveFile(key: string, data: ArrayBuffer | Uint8Array) {
  const full = pathFor(key);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data instanceof Uint8Array ? data : new Uint8Array(data));
}

export async function readStoredFile(key: string) {
  return readFile(pathFor(key));
}

export async function deleteStoredFile(key: string) {
  try {
    await unlink(pathFor(key));
  } catch {
    /* already gone — fine */
  }
}

/** Checks the real file signature, not just the (client-supplied) MIME type. */
export function detectMime(bytes: Uint8Array): string | null {
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith(0x25, 0x50, 0x44, 0x46)) return "application/pdf"; // %PDF
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x89, 0x50, 0x4e, 0x47)) return "image/png";
  if (
    startsWith(0x52, 0x49, 0x46, 0x46) && // RIFF
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // WEBP
  )
    return "image/webp";
  return null;
}

export const EXTENSION_FOR: Record<string, string> = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
