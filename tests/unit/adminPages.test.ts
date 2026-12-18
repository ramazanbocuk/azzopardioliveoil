import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The admin layout shows the sign-in and two-factor screens, but it does not
 * stop a page from running: Next.js renders a page alongside its layout and
 * sends the page's data in the same response. A page that read the database
 * for a password-only session leaked it under the two-factor screen (security
 * assessment 2026-12, H-09). So each page must check for itself.
 */
const ADMIN = path.resolve(import.meta.dirname, "../../src/app/admin");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return pages(full);
    return name === "page.tsx" ? [full] : [];
  });
}

const relative = (file: string) => path.relative(ADMIN, file);
const all = pages(ADMIN).map((file) => ({ file: relative(file), source: readFileSync(file, "utf8") }));

describe("admin pages", () => {
  it("finds the pages", () => {
    expect(all.length).toBeGreaterThan(40);
  });

  it("render nothing for a session that has not set up two-factor sign-in", () => {
    const missing = all.filter(({ source }) => source.includes("adminCtx()") && !source.includes("if (!ctx.admin || mustEnrol(ctx.admin)) return null;"));
    expect(missing.map(({ file }) => file)).toEqual([]);
  });

  it("check the role before reading producer, supplier or lot records directly", () => {
    const secret = /ctx\.db\.(producer|supplier|batch|batchDocument|labResult)\b/;
    const unguarded = all.filter(({ source }) => secret.test(source) && !/requireAdmin\(ctx, "[A-Z]+", "(traceability|suppliers|inventory)"\)/.test(source));
    expect(unguarded.map(({ file }) => file)).toEqual([]);
  });
});
