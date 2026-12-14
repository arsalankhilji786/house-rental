import sharp from "sharp";
import { MAX_UPLOAD_BYTES } from "../../lib/constants.ts";
import { badRequest } from "../errors.ts";

const SIGNATURES = [
  { mime: "application/pdf", ext: "pdf", test: (b: Buffer) => b.subarray(0, 5).toString() === "%PDF-" },
  { mime: "image/jpeg", ext: "jpg", test: (b: Buffer) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b: Buffer) => b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" },
  {
    mime: "image/webp",
    ext: "webp",
    test: (b: Buffer) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP",
  },
];

/** Reads an uploaded file and identifies it by its contents, not its name. */
export async function readFile(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) {
    throw badRequest("Choose a file to upload.", { file: "Choose a file to upload." });
  }
  if (value.size > MAX_UPLOAD_BYTES) throw badRequest("Files must be 5 MB or smaller.");

  const data = Buffer.from(await value.arrayBuffer());
  const type = SIGNATURES.find((s) => s.test(data));
  if (!type) throw badRequest("Upload a PDF, JPG, PNG or WebP file.");
  return { data, mime: type.mime, ext: type.ext };
}

/**
 * Re-encodes a listing photo: confirms it really is an image, limits its size and
 * strips metadata such as the GPS position where it was taken.
 */
export async function processPhoto(value: FormDataEntryValue | null): Promise<Buffer> {
  const file = await readFile(value);
  if (file.mime === "application/pdf") throw badRequest("Photos must be JPG, PNG or WebP.");
  try {
    return await sharp(file.data, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize(1600, 1200, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw badRequest("That image could not be read. Try another file.");
  }
}
