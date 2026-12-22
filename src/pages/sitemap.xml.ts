// The site's page list. The Cerberus Workspace reads it to show this site's pages
// (Website → Pages, where each page can get a chat widget), and search engines use it.
import type { APIRoute } from 'astro';
import { postsFor, postDate } from '../lib/hub';
import { BOOKING_ON } from '../site';

const PAGES = ['/', '/blog/', ...(BOOKING_ON ? ['/book/'] : []), '/clone/', '/privacy/', '/terms/'];

export const GET: APIRoute = ({ site }) => {
  const base = (site?.href || 'https://bradbrondt.vercel.app/').replace(/\/$/, '');
  const urls = [
    ...PAGES.map((p) => ({ loc: base + p, lastmod: '' })),
    ...postsFor('en').map((p) => ({ loc: `${base}/blog/${p.slug}/`, lastmod: postDate(p) })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
