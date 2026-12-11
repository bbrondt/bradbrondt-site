import { hubChatIsWidget } from './lib/hub';

// One place for the things that change on this site.

// Staging until bradbrondt.com is pointed here. Flip to false at launch:
// it removes the pink "staging preview" bar, the noindex tag and the
// empty video placeholders.
export const STAGING = true;

// VSLs. Drop the file in public/video/ and put its path here.
// An empty `src` hides that spot on the live site (it shows a placeholder on staging).
export const videos = {
  // Hero: a silent loop plays until the visitor taps "Watch with sound",
  // then the full video plays with captions.
  hero: {
    loop: '/video/loop.mp4',
    full: '/video/story.mp4',
    poster: '/video/poster.jpg',
    captions: '/video/story.vtt',
    length: '1:22',
  },
  // Story section: the long video about Brad (16:9).
  story: { src: '', poster: '', captions: '', label: 'Watch the whole story', ratio: '16:9', script: 'Brad Brondt site: my story (long video)' },
  // One short video per service section (9:16, recorded on the phone).
  mortgage: { src: '', poster: '', captions: '', label: 'How my mortgage team works', ratio: '9:16', script: 'Brad Brondt site: buying or refinancing' },
  pros: { src: '', poster: '', captions: '', label: 'What I built for loan officers and agents', ratio: '9:16', script: 'Brad Brondt site: loan officers and agents' },
  local: { src: '', poster: '', captions: '', label: 'Custom systems for local businesses', ratio: '9:16', script: 'Brad Brondt site: local service businesses' },
};

// Who runs this site, for the privacy policy, terms and A2P (10DLC) registration.
// Brad registers as a sole proprietor, so these must match his A2P registration
// exactly. An empty value shows a "needed" placeholder on staging.
export const owner = {
  name: 'Bradley Brondt',         // legal name of the sole proprietor
  brand: 'Brad Brondt',           // the SMS program / brand name
  site: 'bradbrondt.com',
  email: 'bbrondt@gmail.com',     // support email (Brad, 2026-12-11; will change later)
  phone: '609-220-3744',          // support phone (Brad, 2026-12-11; will change later)
  cityState: '262 Shingowack Trail, Medford Lakes, New Jersey', // mailing address (Brad, 2026-12-11)
  state: 'New Jersey',            // governing law
  lastUpdated: 'December 11, 2026',
};

// The chat widget normally comes from the Workspace (Website → Tracking & code →
// chat widget embed). This ID is only a fallback when the Workspace has none.
export const chatWidgetId = '';

/**
 * Booking page (/demo) on or off. OFF while A2P 10DLC review runs (2026-12-11, Brad's call): the chat widget must be
 * the only place on the site that collects text-message consent, and /demo has its own SMS consent box.
 * Off = /demo redirects home, every "Book a call" becomes "Chat with me" (opens the chat widget), /demo leaves the
 * sitemap, and the legal pages name only the chat widget as the opt-in. Turn back on once Brad is A2P approved.
 */
export const BOOKING_ON = false;
export const cta = BOOKING_ON
  ? { href: '/demo', label: 'Book a call with me', short: 'Book a call' }
  : { href: '#chat', label: 'Chat with me', short: 'Chat with me' };

// Going live without the A2P details would publish policies with no support
// contact and a chat CTA with no chat. Fail the build instead.
if (!STAGING) {
  const missing = (['email', 'phone', 'cityState'] as const).filter((k) => !owner[k]);
  if (!chatWidgetId && !hubChatIsWidget) missing.push('chat widget (Workspace → Tracking & code)' as never);
  if (missing.length) throw new Error(`site.ts: set ${missing.join(', ')} before turning STAGING off`);
}
