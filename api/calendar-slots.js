// GET /api/calendar-slots?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&timezone=America/New_York
// Open times on the calendar picked in the Brad Brondt Workspace (Website → Booking calendar). Forwards to the
// Cerberus Sites Hub with the site key, which stays on the server. Answer: { slots: { "YYYY-MM-DD": { slots: [ISO…] } }, configured }.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const q = new URLSearchParams();
  for (const k of ['startDate', 'endDate', 'timezone']) { const v = req.query?.[k]; if (typeof v === 'string' && v) q.set(k, v.slice(0, 64)); }
  const hub = (process.env.SITE_HUB_URL || 'https://cerberuscrm.com').replace(/\/+$/, '');
  const key = (process.env.SITE_KEY || '').trim();
  if (!key) return res.status(200).json({ slots: {}, configured: false, error: 'not_configured' });
  try {
    const r = await fetch(`${hub}/api/sites/calendar/slots?${q}`, { headers: { 'X-Site-Key': key, Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) console.error('[calendar-slots] hub answered', r.status, data);
    return res.status(r.ok ? 200 : 502).json(data);
  } catch (e) {
    console.error('[calendar-slots] hub unreachable', String(e?.message || e));
    return res.status(502).json({ error: 'hub_unreachable' });
  }
}
