import { PDFDocument } from "pdf-lib";
import { AppError } from "./errors";

/**
 * Rebuilds a PDF from its pages alone, for publishing.
 *
 * The new file has no document information (author, title, creator, the
 * software that made it), no XMP metadata, no attachments, no outline and none
 * of the earlier revisions an edited PDF keeps inside it: only the pages are
 * copied across. It does not remove words printed on a page; a person checks
 * those before the document is verified (security assessment 2026-12, H-03).
 */
export async function rebuildPdf(data: Uint8Array): Promise<Uint8Array<ArrayBuffer>> {
  let source: PDFDocument;
  try {
    source = await PDFDocument.load(data, { updateMetadata: false });
  } catch {
    throw new AppError("BAD_INPUT", "That PDF could not be read. If it is password-protected, save an unprotected copy and upload that.");
  }
  const copy = await PDFDocument.create({ updateMetadata: false });
  const pages = await copy.copyPages(source, source.getPageIndices());
  for (const page of pages) copy.addPage(page);
  const saved = await copy.save({ useObjectStreams: false });
  const bytes = new Uint8Array(new ArrayBuffer(saved.length));
  bytes.set(saved);
  return bytes;
}
