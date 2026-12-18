import sharp from "sharp";
import type { Db } from "./db";
import { AppError } from "./errors";

export type PhotoMime = "image/jpeg" | "image/png" | "image/webp";

/** Large enough for any camera, small enough that a crafted file cannot exhaust memory. */
const MAX_PIXELS = 60_000_000;

/**
 * Re-encodes an uploaded photo so that only the picture is kept.
 *
 * A phone photo carries metadata: the GPS position where it was taken, the
 * camera owner's name, a description, editing history. Taken at a grove or a
 * mill, that would tell any visitor where an oil comes from, which the owners
 * keep secret (security assessment 2026-12, H-02). Re-encoding drops all of it,
 * after turning the picture upright from its orientation tag.
 */
export async function cleanPhoto(data: Uint8Array, mime: PhotoMime): Promise<{ data: Uint8Array<ArrayBuffer>; mime: PhotoMime }> {
  try {
    const image = sharp(data, { limitInputPixels: MAX_PIXELS, failOn: "error" }).rotate();
    const output = mime === "image/png" ? image.png({ compressionLevel: 9 }) : mime === "image/webp" ? image.webp({ quality: 86 }) : image.jpeg({ quality: 86, mozjpeg: true });
    const buffer = await output.toBuffer();
    const bytes = new Uint8Array(new ArrayBuffer(buffer.length));
    bytes.set(buffer);
    return { data: bytes, mime };
  } catch {
    throw new AppError("BAD_INPUT", "That image could not be read. Export it again as JPEG, PNG or WebP and try again.");
  }
}

/**
 * Cleans photos uploaded before uploads were cleaned, once. Each one gets a new
 * id, because browsers and caches may keep the old address for a year. Run it
 * with `npm run photos:clean`. Running it again cleans them again, harmlessly.
 */
export async function recleanStoredPhotos(db: Db): Promise<{ cleaned: number; failed: string[] }> {
  const images = await db.productImage.findMany({ where: { data: { not: null } }, select: { id: true, productId: true, alt: true, position: true, data: true, mime: true } });
  const failed: string[] = [];
  let cleaned = 0;
  for (const image of images) {
    const mime = image.mime === "image/png" || image.mime === "image/webp" ? image.mime : "image/jpeg";
    const clean = await cleanPhoto(image.data!, mime).catch(() => null);
    if (!clean) {
      failed.push(image.id);
      continue;
    }
    await db.$transaction(async (tx) => {
      const created = await tx.productImage.create({ data: { productId: image.productId, url: "", alt: image.alt, position: image.position, data: clean.data, mime: clean.mime, bytes: clean.data.length } });
      await tx.productImage.update({ where: { id: created.id }, data: { url: `/media/${created.id}` } });
      await tx.productImage.delete({ where: { id: image.id } });
      await tx.auditLog.create({ data: { actorType: "system", action: "product.photo.clean", entity: "Product", entityId: image.productId, data: { from: image.id, to: created.id } } });
    });
    cleaned += 1;
  }
  return { cleaned, failed };
}
