/**
 * Removes location, camera and author metadata from product photos that were
 * uploaded before uploads were cleaned automatically, and gives each a new
 * address so no cached copy of the old file is served again.
 *
 *   npm run photos:clean
 *
 * Uses DATABASE_URL from .env, or from the environment. Safe to run twice.
 */
import "dotenv/config";
import { getPrisma } from "../src/server/db";
import { recleanStoredPhotos } from "../src/server/photos";

recleanStoredPhotos(getPrisma()).then(
  ({ cleaned, failed }) => {
    console.log(`${cleaned} photo${cleaned === 1 ? "" : "s"} cleaned.${failed.length ? ` Could not read ${failed.length}: ${failed.join(", ")}. Delete and upload them again in Admin → Products.` : ""}`);
    process.exit(failed.length ? 1 : 0);
  },
  (error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
