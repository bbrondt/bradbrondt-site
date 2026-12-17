import { hubChatIsWidget } from './lib/hub';

// One place for the things that change on this site.

// Live on www.bradbrondt.com since A2P approval (Brad, 2026-12-17). true brings back:
// it removes the pink "staging preview" bar, the noindex tag and the
// empty video placeholders.
export const STAGING = false;

// VSLs. Drop the file in public/video/ and put its path here.
// An empty `src` hides that spot on the live site (it shows a placeholder on staging).
export const videos = {
  // Hero: a silent loop plays until the visitor taps "Watch with sound",
  // then the full video plays with captions.
  hero: {
    loop: '/video/vsl-loop.mp4',
    full: '/video/vsl.mp4',
    poster: '/video/vsl-poster.jpg',
    captions: '/video/vsl.vtt',
    length: '1:52',
  },
  // For now (Brad, 2026-12-11, A2P submission): every slot plays the styled 1:52 VSL (9:16) until each
  // section's own video is recorded; swap `src` per slot as they come in.
  // Story section: the long video about Brad.
  story: { src: '/video/vsl.mp4', poster: '/video/vsl-poster.jpg', captions: '/video/vsl.vtt', label: 'Watch my story', ratio: '9:16', script: 'Brad Brondt site: my story (long video)' },
  // One short video per service section (9:16, recorded on the phone).
  mortgage: { src: '/video/vsl.mp4', poster: '/video/vsl-poster.jpg', captions: '/video/vsl.vtt', label: 'Watch my story', ratio: '9:16', script: 'Brad Brondt site: buying or refinancing' },
  pros: { src: '/video/vsl.mp4', poster: '/video/vsl-poster.jpg', captions: '/video/vsl.vtt', label: 'Watch my story', ratio: '9:16', script: 'Brad Brondt site: loan officers and agents' },
  local: { src: '/video/vsl.mp4', poster: '/video/vsl-poster.jpg', captions: '/video/vsl.vtt', label: 'Watch my story', ratio: '9:16', script: 'Brad Brondt site: local service businesses' },
};

// Who runs this site, for the privacy policy, terms and A2P (10DLC) registration.
// Brad registers as a sole proprietor, so these must match his A2P registration
// exactly. An empty value shows a "needed" placeholder on staging.
export const owner = {
  name: 'Bradley Brondt',         // legal name of the sole proprietor
  brand: 'Brad Brondt',           // the SMS program / brand name
  site: 'bradbrondt.com',
  email: 'talktome@bradbrondt.com', // public contact email (Brad, 2026-12-14, after A2P approval)
  phone: '856-702-5403',          // public phone, call or text (Brad, 2026-12-14, after A2P approval)
  cityState: '262 Shingowack Trail, Medford Lakes, New Jersey', // mailing address (Brad, 2026-12-11)
  state: 'New Jersey',            // governing law
  lastUpdated: 'December 14, 2026',
};

// The chat widget normally comes from the Workspace (Website → Tracking & code →
// chat widget embed). This ID is only a fallback when the Workspace has none.
export const chatWidgetId = '';

/**
 * Booking page (/demo) on or off. ON (Brad, 2026-12-11): booking is the A2P opt-in, with two optional, unchecked text
 * boxes (transactional and marketing; wording in src/consent.js). The HighLevel chat widget has its own two boxes.
 * Off = /demo redirects home, every "Book a call" becomes "Chat with me" (opens the chat widget), /demo leaves the
 * sitemap, and the legal pages name only the chat widget as the opt-in.
 */
export const BOOKING_ON = true;
export const cta = BOOKING_ON
  ? { href: '/demo', label: 'Book a call with me', short: 'Book a call' }
  : { href: '#chat', label: 'Chat with me', short: 'Chat with me' };

// Going live without the A2P details would publish policies with no support
// contact and a chat CTA with no chat. Fail the build instead.
if (!STAGING) {
  const missing = (['email', 'phone', 'cityState'] as const).filter((k) => !owner[k]);
  // The chat widget is only required when the site's buttons open it (BOOKING_ON false); with booking on they go to /demo.
  if (!BOOKING_ON && !chatWidgetId && !hubChatIsWidget) missing.push('chat widget (Workspace → Tracking & code)' as never);
  if (missing.length) throw new Error(`site.ts: set ${missing.join(', ')} before turning STAGING off`);
}
