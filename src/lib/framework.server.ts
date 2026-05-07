import "server-only";
import fs from "node:fs";
import path from "node:path";

let cachedFramework: string | null = null;
export function loadFrameworkMd(): string {
  if (cachedFramework) return cachedFramework;
  const p = path.join(process.cwd(), "docs", "framework.md");
  cachedFramework = fs.readFileSync(p, "utf8");
  return cachedFramework;
}

let cachedExemplars: string | null = null;
export function loadExemplarsMd(): string {
  if (cachedExemplars !== null) return cachedExemplars;
  const p = path.join(process.cwd(), "docs", "exemplars.md");
  try {
    cachedExemplars = fs.readFileSync(p, "utf8");
  } catch {
    cachedExemplars = "";
  }
  return cachedExemplars;
}

// Concatenates user-provided private reference material from docs/sources/private/.
// Only .md and .txt are loaded. Folder is gitignored, so contents never leave the host.
let cachedPrivate: string | null = null;
export function loadPrivateSources(): string {
  if (cachedPrivate !== null) return cachedPrivate;
  const dir = path.join(process.cwd(), "docs", "sources", "private");
  let combined = "";
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      if (!e.isFile()) continue;
      if (!/\.(md|txt)$/i.test(e.name)) continue;
      const text = fs.readFileSync(path.join(dir, e.name), "utf8");
      combined += `\n\n## Source: ${e.name}\n\n${text}`;
    }
  } catch {

  }
  cachedPrivate = combined;
  return cachedPrivate;
}
