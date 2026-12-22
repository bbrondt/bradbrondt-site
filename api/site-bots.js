// GET /api/site-bots?path=/privacy → { code: "<script …>" | null }
// The chat widget picked for a page in the Brad Brondt Workspace (Website → Pages), looked up live so a new
// pick shows up without a rebuild (the Workspace doesn't rebuild the site when page widgets change).
// Same rule as the mortgage template's /api/site-bots: the page's own pick, "none" = no widget, else the default.
// The site key stays on the server. Widget code is public: it is injected into public pages anyway.
let cache = { at: 0, bots: null };
// Pages that moved: until the new address has its own pick in the Workspace, it keeps the old address's pick
// (the chat widget is off on the booking page, which was /demo until 2026-12-22).
const MOVED = { '/book': '/demo' };

export default async function handler(req, res) {
  const raw = String(req.query?.path || '/');
  const path = raw.replace(/\/+$/, '') || '/';
  const hub = (process.env.SITE_HUB_URL || 'https://cerberuscrm.com').replace(/\/+$/, '');
  const key = (process.env.SITE_KEY || '').trim();
  res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
  if (!key) return res.status(200).json({ code: null });
  try {
    if (!cache.bots || Date.now() - cache.at > 30_000) {
      const r = await fetch(`${hub}/api/sites/config`, { headers: { 'X-Site-Key': key }, signal: AbortSignal.timeout(5000) });
      if (r.ok) cache = { at: Date.now(), bots: (await r.json())?.bots || {} };
    }
    const b = cache.bots || {};
    const widgets = Array.isArray(b.widgets) ? b.widgets : [];
    const pages = b.pages && typeof b.pages === 'object' ? b.pages : {};
    const page = !(path in pages) && MOVED[path] in pages ? MOVED[path] : path;
    let code = null;
    if (widgets.length) {
      const id = page in pages ? pages[page] : b.default_widget_id;
      code = id ? widgets.find((w) => w && w.id === id)?.code || null : null;
    } else if (typeof b.chat_widget_embed === 'string' && b.chat_widget_embed.trim()) {
      code = b.chat_widget_embed;
    }
    return res.status(200).json({ code, off: widgets.length > 0 && page in pages && pages[page] === null });
  } catch {
    return res.status(200).json({ code: null });
  }
}
