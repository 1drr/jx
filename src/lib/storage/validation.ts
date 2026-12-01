/**
 * Safe image-upload validation for R2 MEDIA uploads.
 * Checks: declared MIME type whitelist, size cap, and MAGIC BYTES
 * (the first bytes must actually match the claimed type — extension and
 * Content-Type headers are attacker-controlled, file content is not).
 */
import { ulid } from "ulid";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

interface MagicSignature {
  mime: string;
  ext: string;
  /** Byte prefix + optional offset probe (ftyp boxes). */
  bytes: number[];
  probe?: { offset: number; bytes: number[] };
}

const SIGNATURES: MagicSignature[] = [
  { mime: "image/jpeg", ext: "jpg", bytes: [0xff, 0xd8, 0xff] },
  { mime: "image/png", ext: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  {
    // WEBP: "RIFF" .... "WEBP"
    mime: "image/webp",
    ext: "webp",
    bytes: [0x52, 0x49, 0x46, 0x46],
    probe: { offset: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
  },
  {
    // AVIF: .... "ftypavif"
    mime: "image/avif",
    ext: "avif",
    bytes: [0x00, 0x00, 0x00],
    probe: { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] },
  },
];

export type UploadValidationResult =
  | { ok: true; ext: string; mime: string; key: string }
  | { ok: false; reason: "too_large" | "bad_type" | "magic_mismatch" | "empty" };

function startsWith(bytes: Uint8Array, prefix: number[], offset = 0): boolean {
  if (bytes.length < offset + prefix.length) return false;
  return prefix.every((b, i) => bytes[offset + i] === b);
}

export async function validateImageUpload(
  file: File,
  folder = "products",
): Promise<UploadValidationResult> {
  if (file.size <= 0) return { ok: false, reason: "empty" };
  if (file.size > MAX_UPLOAD_BYTES) return { ok: false, reason: "too_large" };

  const sig = SIGNATURES.find((s) => s.mime === file.type);
  // Declared type must be on the whitelist.
  if (!sig) return { ok: false, reason: "bad_type" };

  // Sniff the real content — declared type and actual bytes must agree.
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!startsWith(head, sig.bytes)) return { ok: false, reason: "magic_mismatch" };
  if (sig.probe && !startsWith(head, sig.probe.bytes, sig.probe.offset)) {
    return { ok: false, reason: "magic_mismatch" };
  }

  return {
    ok: true,
    ext: sig.ext,
    mime: sig.mime,
    key: `${folder}/${ulid()}.${sig.ext}`,
  };
}
