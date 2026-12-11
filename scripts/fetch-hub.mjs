// Ported from the Astro realtor template (Realtor Sites/_TEMPLATE - Realtor Website (Astro)/scripts/fetch-hub.mjs).
// Pulls this site's settings, blog posts and team from the Cerberus Sites Hub at build time (prebuild):
//   GET {SITE_HUB_URL}/api/sites/config  → src/data/hub-config.json
//   GET {SITE_HUB_URL}/api/sites/posts   → src/data/hub-posts.json
//   GET {SITE_HUB_URL}/api/sites/team    → src/data/hub-team.json
// Each needs the X-Site-Key header (SITE_KEY). SITE_HUB_URL + SITE_KEY are set on Vercel; locally they are usually unset,
// in which case the committed snapshots are used. A build must never fail because of the hub: any error keeps the existing
// snapshot for that endpoint and logs a warning.
import fs from "node:fs";
import path from "node:path";

const DIR = "src/data";
const TIMEOUT_MS = 10_000;
const ENDPOINTS = {
  config: { file: path.join(DIR, "hub-config.json"), path: "/api/sites/config", empty: {}, valid: (d) => d && typeof d === "object" && !Array.isArray(d) },
  posts: { file: path.join(DIR, "hub-posts.json"), path: "/api/sites/posts", empty: { posts: [] }, valid: (d) => d && typeof d === "object" && Array.isArray(d.posts) },
  team: { file: path.join(DIR, "hub-team.json"), path: "/api/sites/team", empty: { team: [] }, valid: (d) => d && typeof d === "object" && Array.isArray(d.team) },
};

try {
  // The snapshots are committed; if one is missing (fresh checkout gone wrong), seed it so the site still builds.
  fs.mkdirSync(DIR, { recursive: true });
  for (const e of Object.values(ENDPOINTS)) if (!fs.existsSync(e.file)) fs.writeFileSync(e.file, JSON.stringify(e.empty, null, 2) + "\n");

  const hub = (process.env.SITE_HUB_URL || "").trim().replace(/\/+$/, "");
  const key = (process.env.SITE_KEY || "").trim();
  if (!hub || !key) {
    console.log("[fetch-hub] SITE_HUB_URL / SITE_KEY not set — using the committed src/data/hub-*.json snapshots");
  } else {
    for (const [name, e] of Object.entries(ENDPOINTS)) {
      const url = hub + e.path;
      try {
        const res = await fetch(url, { headers: { "X-Site-Key": key, Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!e.valid(data)) throw new Error("unexpected response shape");
        fs.writeFileSync(e.file, JSON.stringify(data, null, 2) + "\n");
        const extra = name === "posts" ? `${data.posts.length} post(s)` : name === "team" ? `${data.team.length} team member(s)` : `site ${data.site?.name ?? "?"}`;
        console.log(`[fetch-hub] ${name}: wrote ${e.file} (${extra}${data.generated_at ? `, generated ${data.generated_at}` : ""})`);
      } catch (err) {
        console.warn(`[fetch-hub] WARNING: could not fetch ${name} from ${url} (${err?.message || err}) — keeping the existing ${e.file}`);
      }
    }
  }
} catch (err) {
  console.warn(`[fetch-hub] WARNING: ${err?.message || err} — keeping the existing snapshots`);
}
process.exitCode = 0;
