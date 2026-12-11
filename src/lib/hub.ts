// Ported from the Astro realtor template (src/lib/hub.ts): blog posts, tracking, snippets and the chat widget.
/**
 * Build-time data from the Cerberus Sites Hub: blog posts, the team, and per-site settings (tracking ids, snippets,
 * calendars, bots, videos, logo size). scripts/fetch-hub.mjs (prebuild) refreshes src/data/hub-config.json, hub-posts.json,
 * and hub-team.json when SITE_HUB_URL and SITE_KEY are set; otherwise the committed snapshots are used.
 * Every file is optional here: a missing or malformed file behaves like an empty one, so the site always builds and falls
 * back to the page's own copy.
 */
type Lang = "en" | "es";

export interface HubConfig {
  site?: { name: string; domain: string; industry: string; status: string };
  spec?: Record<string, unknown>;
  tracking?: { meta_pixel_id?: string | null; ga4_id?: string | null; gtm_container_id?: string | null } | null;
  snippets?: { head?: string | null; body_start?: string | null; body_end?: string | null } | null;
  calendars?: { label: string; ghl_calendar_id: string; url: string }[];
  bots?: { chat_widget_embed?: string | null; ai_agent_id?: string | null; widgets?: { id: string; name?: string; code: string }[]; pages?: Record<string, string | null>; default_widget_id?: string | null } | null;
  /** Workspace → Pages → Logo size: the header logo's height on a computer, in px. */
  appearance?: { logo_height?: number } | null;
  /** Videos uploaded in the Workspace (Website → Pages), by slot. Only "homepage" is read here. */
  videos?: Record<string, { url?: string; poster?: string | null; preview?: string | null; duration?: string | null } | null>;
  generated_at?: string;
}

/** Extras a content tool delivers with a post (site_posts.meta in the hub). Every field is optional. */
export interface HubPostMeta {
  tldr?: string | null;
  category?: string | null;
  tags?: string[];
  faq_items?: { question: string; answer: string }[];
  key_takeaways?: string[];
  youtube?: { id?: string; url?: string; title?: string | null; thumbnail_url?: string | null } | null;
  sources?: { title?: string; url?: string; publisher?: string | null; published_at?: string | null }[];
  cover_image_alt?: string | null;
  primary_question?: string | null;
  primary_answer?: string | null;
}

export interface HubPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body_html: string;
  cover_image_url: string | null;
  publish_at: string | null;
  author: string | null;
  seo: { title?: string | null; description?: string | null };
  language: Lang;
  updated_at: string;
  meta: HubPostMeta;
}

// import.meta.glob (not a static import) so a missing snapshot file is an empty object rather than a build error.
const files = import.meta.glob("../data/hub-*.json", { eager: true, import: "default" }) as Record<string, unknown>;
const obj = (v: unknown): Record<string, any> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, any>) : {});
/** A trimmed non-empty string, or "" for anything else (null, numbers, whitespace). */
export const hubStr = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** The /api/sites/config response, or {} when nothing has been fetched yet. */
export const hubConfig: HubConfig = obj(files["../data/hub-config.json"]);

/** Tracking ids from the hub, validated once (they are inlined into scripts): "" when unset or malformed. */
const idOf = (name: string, v: unknown, re: RegExp): string => { const x = hubStr(v); if (x && !re.test(x)) { console.warn(`[hub] ignoring malformed ${name}: ${JSON.stringify(x)}`); return ""; } return x; };
export const hubTracking = { metaPixelId: idOf("tracking.meta_pixel_id", hubConfig.tracking?.meta_pixel_id, /^\d+$/), ga4Id: idOf("tracking.ga4_id", hubConfig.tracking?.ga4_id, /^G-[A-Z0-9]+$/i), gtmId: idOf("tracking.gtm_container_id", hubConfig.tracking?.gtm_container_id, /^GTM-[A-Z0-9]+$/i) };
/** Raw HTML snippets from the hub for <head> and the end of <body>: "" when unset. */
export const hubSnippets = { head: hubStr(hubConfig.snippets?.head), bodyStart: hubStr(hubConfig.snippets?.body_start), bodyEnd: hubStr(hubConfig.snippets?.body_end) };
/** The chat widget embed pasted in the hub (Tracking & code → Chat widget): "" when unset. Loaded at the end of <body>. */
export const hubBots = { chatWidgetEmbed: hubStr(hubConfig.bots?.chat_widget_embed) };
/** True when the Workspace embed looks like a HighLevel chat widget (loader script plus a widget id), not some other code. */
export const hubChatIsWidget = /leadconnectorhq\.com|msgsndr\.com/i.test(hubBots.chatWidgetEmbed) && /data-widget-id\s*=/i.test(hubBots.chatWidgetEmbed);
/** Live posts in both languages, newest first (the hub's order). Posts without a usable slug, title or body are dropped. */
const raw = obj(files["../data/hub-posts.json"]).posts;
const seen = new Set<string>();
export const posts: HubPost[] = (Array.isArray(raw) ? raw : [])
  .filter((p: any) => p && typeof p === "object" && hubStr(p.slug) && !hubStr(p.slug).includes("/") && hubStr(p.title) && typeof p.body_html === "string")
  .map((p: any): HubPost => ({
    ...p,
    slug: hubStr(p.slug), title: hubStr(p.title), language: p.language === "es" ? "es" : "en", seo: obj(p.seo),
    excerpt: hubStr(p.excerpt) || null, cover_image_url: hubStr(p.cover_image_url) || null, publish_at: hubStr(p.publish_at) || null, author: hubStr(p.author) || null,
    meta: obj(p.meta) as HubPostMeta,
  }))
  .filter((p) => { const k = `${p.language}/${p.slug}`; if (seen.has(k)) return false; seen.add(k); return true; });

export const postsFor = (lang: Lang): HubPost[] => posts.filter((p) => p.language === lang);
export const findPost = (lang: Lang, slug: string): HubPost | undefined => posts.find((p) => p.language === lang && p.slug === slug);

/**
 * getStaticPaths for one language tree (/blog/[slug] → "en", /es/blog/[slug] → "es"): one page per slug across BOTH
 * languages, so every post exists in both trees and the i18n twin check passes. When an English and a Spanish post share
 * a slug, the tree's own language wins, so /blog/x and /es/blog/x are real translation twins.
 */
export function blogPaths(treeLang: Lang = "en") {
  const bySlug = new Map<string, HubPost>();
  for (const p of posts) { const cur = bySlug.get(p.slug); if (!cur || (cur.language !== treeLang && p.language === treeLang)) bySlug.set(p.slug, p); }
  return [...bySlug.values()].map((post) => ({ params: { slug: post.slug }, props: { post } }));
}

/** The YYYY-MM-DD part of publish_at (what formatDate in i18n.ts takes), or "" when the post has no publish date. */
export const postDate = (p: HubPost): string => /^\d{4}-\d{2}-\d{2}/.exec(p.publish_at || "")?.[0] || "";

/** Plain text of an HTML fragment: tags stripped, common entities decoded, whitespace collapsed. */
export function textOf(html: string): string {
  return String(html || "")
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (m, h) => { const c = parseInt(h, 16); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : m; })
    .replace(/&#(\d+);/g, (m, n) => { const c = Number(n); return c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : m; })
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ").trim();
}

/** The first ~max characters of an HTML fragment's text, cut at a word boundary. */
export function summarize(html: string, max = 150): string {
  const text = textOf(html);
  if (text.length <= max) return text;
  const head = text.slice(0, max + 1), sp = head.lastIndexOf(" ");
  return (sp > max / 2 ? head.slice(0, sp) : head.slice(0, max)).replace(/[\s,;:.!?–—-]+$/, "") + "…";
}

/** Meta description: the hub's SEO description, else the excerpt, else the first ~150 characters of the body. */
export const postDescription = (p: HubPost): string => hubStr(p.seo?.description) || hubStr(p.excerpt) || summarize(p.body_html, 150);
/** Card teaser: the excerpt, else the first ~160 characters of the body. */
export const postTeaser = (p: HubPost): string => hubStr(p.excerpt) || summarize(p.body_html, 160);

/* ── The extras a post carries (hub meta), each safe to call on any post ── */

const strArray = (v: unknown, max: number): string[] =>
  (Array.isArray(v) ? v : []).map((x) => hubStr(x)).filter(Boolean).slice(0, max);

/** Q&A pairs to render on the page AND put in FAQPage schema. Never one without the other. */
export const postFaqs = (p: HubPost): { question: string; answer: string }[] =>
  (Array.isArray(p.meta?.faq_items) ? p.meta.faq_items : [])
    .map((f) => ({ question: hubStr(f?.question), answer: hubStr(f?.answer) }))
    .filter((f) => f.question && f.answer)
    .slice(0, 12);

/** The short answer that belongs directly under the H1 (answer-first writing). */
export const postTldr = (p: HubPost): string => hubStr(p.meta?.tldr) || hubStr(p.meta?.primary_answer);

export const postTakeaways = (p: HubPost): string[] => strArray(p.meta?.key_takeaways, 8);
export const postCategory = (p: HubPost): string => hubStr(p.meta?.category);
export const postTags = (p: HubPost): string[] => strArray(p.meta?.tags, 8);
export const postCoverAlt = (p: HubPost): string => hubStr(p.meta?.cover_image_alt);

/** A YouTube id only when it looks like one, so a bad value can never build a broken embed. */
export const postYouTubeId = (p: HubPost): string => {
  const id = hubStr(p.meta?.youtube?.id);
  return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
};

/** Named sources for factual claims, http(s) only. */
export const postSources = (p: HubPost): { title: string; url: string; publisher: string }[] =>
  (Array.isArray(p.meta?.sources) ? p.meta.sources : [])
    .map((x) => ({ title: hubStr(x?.title), url: hubStr(x?.url), publisher: hubStr(x?.publisher) }))
    .filter((x) => x.title && /^https?:\/\//i.test(x.url))
    .slice(0, 12);

/** The YYYY-MM-DD the post was last changed, but only when that is a later day than publication. */
export const postUpdatedDate = (p: HubPost): string => {
  const pub = /^\d{4}-\d{2}-\d{2}/.exec(p.publish_at || "")?.[0] || "";
  const upd = /^\d{4}-\d{2}-\d{2}/.exec(p.updated_at || "")?.[0] || "";
  return upd && pub && upd > pub ? upd : "";
};

/**
 * The chat widget code for one page, as chosen in the Workspace (Website → Pages): the page's own pick,
 * nothing when the page is set to no widget, else the default widget (chat_widget_embed).
 */
export function chatEmbedFor(pathname: string): string {
  const bots = hubConfig.bots || {};
  const path = pathname.replace(/\/+$/, '') || '/';
  const pages = bots.pages && typeof bots.pages === 'object' ? bots.pages : {};
  if (path in pages) {
    const id = pages[path];
    if (id === null) return '';
    const w = (Array.isArray(bots.widgets) ? bots.widgets : []).find((x) => x && x.id === id);
    if (w && hubStr(w.code)) return hubStr(w.code);
  }
  return hubBots.chatWidgetEmbed;
}

/** True when the Workspace sets this page to show no chat widget at all. */
export function chatOffFor(pathname: string): boolean {
  const pages = hubConfig.bots?.pages;
  const path = pathname.replace(/\/+$/, '') || '/';
  return Boolean(pages && typeof pages === 'object' && path in pages && pages[path] === null);
}
