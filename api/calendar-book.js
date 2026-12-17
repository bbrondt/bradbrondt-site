// POST /api/calendar-book — books a time through the Cerberus Sites Hub (site key stays on the server). The hub adds or
// updates the contact in Brad's HighLevel, creates the appointment on the Workspace's booking calendar, and stores the
// consent record with the booking lead (proof of opt-in for A2P). HighLevel sends the confirmations.
// Required (Brad, 2026-12-17): first and last name, email, a 10-digit US mobile, "Why are we meeting?" and a time.
// The two text-message consent boxes stay optional and never pre-checked: a phone number is not SMS consent.
import { SMS_TRANSACTIONAL, SMS_MARKETING, CONSENT_LINKS } from '../src/consent.js';

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const norm = (p) => { let d = p.replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? `+1${d}` : ''; };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'method' });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const first_name = str(b.first_name, 100), last_name = str(b.last_name, 100);
  const name = [first_name, last_name].filter(Boolean).join(' ');
  const email = str(b.email, 254), slot = str(b.slot, 60);
  const rawPhone = str(b.phone, 40), phone = rawPhone ? norm(rawPhone) : '';
  const reason = str(b.reason, 1000);
  if (first_name.length < 1 || last_name.length < 1 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ ok: false, error: 'name_email' });
  if (!phone) return res.status(400).json({ ok: false, error: 'phone' });
  if (reason.length < 5) return res.status(400).json({ ok: false, error: 'reason' });
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)$/.test(slot)) return res.status(400).json({ ok: false, error: 'slot' });

  const transactional = Boolean(phone) && b.sms_transactional === true;
  const marketing = Boolean(phone) && b.sms_marketing === true;
  const hub = (process.env.SITE_HUB_URL || 'https://cerberuscrm.com').replace(/\/+$/, '');
  const key = (process.env.SITE_KEY || '').trim();
  if (!key) return res.status(503).json({ ok: false, error: 'not_configured' });

  const cookies = req.headers.cookie || '';
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || undefined;
  const ua = req.headers['user-agent'] || undefined;
  const tags = ['website-booking', ...(transactional ? ['sms-consent-transactional'] : []), ...(marketing ? ['sms-consent-marketing'] : [])];
  const notes = `Why we're meeting: ${reason}`;
  const payload = {
    name, first_name, last_name, email, phone, slot,
    timezone: str(b.timezone, 64) || undefined, page: str(b.page, 300) || '/demo', language: 'en',
    event_id: str(b.event_id, 100) || crypto.randomUUID(),
    fbp: /_fbp=([^;]+)/.exec(cookies)?.[1], fbc: /_fbc=([^;]+)/.exec(cookies)?.[1],
    referer: req.headers.referer || undefined, ip, user_agent: ua,
    tags, source: 'bradbrondt.com booking',
    notes, // saved by the hub as a note on the HighLevel contact
    consent: {
      captured_at: new Date().toISOString(), page: str(b.page, 300) || '/demo', ip, user_agent: ua, phone: phone || null,
      sms_transactional: transactional, sms_marketing: marketing,
      transactional_text: SMS_TRANSACTIONAL, marketing_text: SMS_MARKETING, links_shown: CONSENT_LINKS,
    },
  };
  try {
    const r = await fetch(`${hub}/api/sites/calendar/book`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Site-Key': key }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('[calendar-book] hub rejected the booking', r.status, data); return res.status(r.status >= 500 ? 502 : 400).json({ ok: false, error: data?.error || `hub_${r.status}` }); }
    return res.status(200).json({ ok: true, appointment_id: data?.appointment_id, starts_at: data?.starts_at });
  } catch (e) {
    console.error('[calendar-book] hub unreachable', String(e?.message || e));
    return res.status(502).json({ ok: false, error: 'hub_unreachable' });
  }
}
