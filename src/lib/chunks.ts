// Binary blobs on the Spark plan (no Cloud Storage): bytes are split into Firestore `Bytes` chunks below the
// 1 MiB document limit. Shared by feedback screenshots and the portrait / avatar images (src/lib/images.ts).
import { Bytes } from "firebase/firestore";

/** Max payload per chunk document; leaves headroom under Firestore's 1 MiB document limit. */
export const CHUNK_BYTES = 900_000;

/** Splits bytes into chunks of at most `size` bytes (empty input = no chunks). */
export function splitBytes(bytes: Uint8Array | null | undefined, size = CHUNK_BYTES): Uint8Array[] {
  const parts: Uint8Array[] = [];
  if (bytes?.length) for (let i = 0; i < bytes.length; i += size) parts.push(bytes.subarray(i, i + size));
  return parts;
}

/** Chunk documents ({ i, data }) back into one byte list in index order. */
export function joinChunks(docs: { i: number; data: Bytes }[]): Uint8Array[] {
  return [...docs].sort((a, b) => a.i - b.i).map((d) => d.data.toUint8Array());
}

export const toBytes = (part: Uint8Array) => Bytes.fromUint8Array(part);
