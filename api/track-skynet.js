/**
 * Message Express — data-only SkyNet tracking (NO iframe, NO paid API)
 * ----------------------------------------------------------------------
 * Vercel serverless function: GET /api/track-skynet?number=020390001990
 *
 * What it does: fetches SkyNet's PUBLIC tracking page on FrontierForce
 * (tracking.frontierforce.com — SkyNet's own tracking portal, the nicer
 * one Youssef sent) and extracts ONLY the tracking data — status +
 * checkpoint events — then returns a small normalized JSON the site
 * renders in its own Arabic design. No SkyNet page chrome, no iframe,
 * no account, no API key, no payment.
 *
 * HOW IT WORKS (verified 2026-12-07 against the live pages):
 * - GET https://tracking.frontierforce.com/go/plm-tracking?stid=skynet&cn=<n>
 *   is a plain, unauthenticated request (no cookies, no auth, no
 *   Cloudflare wall). The page is SERVER-RENDERED: every checkpoint is
 *   embedded in the HTML as an inline-JS block:
 *     var TrackingEventName = "Delivered";
 *     var TrackingNotes = "S*******";
 *     var TrackingLocation = "Paris - FRANCE";
 *     ... <span>26 Oct 2026</span> ... <span class="event-time">09:10 AM</span>
 *   The function parses those blocks with regex. Deterministic: two
 *   fetches of the same number returned byte-identical HTML.
 * - Fallback: POST https://tracking.frontierforce.com/go/plm-tracking_search
 *   with form fields action=gettrack-summary&cn=<n>&stid=skynet returns
 *   JSON { TrackSummary: [ { TrackingNumber, TrackingEventName,
 *   TrackingDate, TrackingDisplayDate, TrackingDisplayTime,
 *   TrackingLocation, ... } ] } — but only the LATEST event (one entry).
 *   Used only when the HTML parse yields no events. stid is REQUIRED
 *   (without it the endpoint 302s to an error page).
 *
 * WHY NOT skynet.net ITSELF: skynet.net's server drops connections from
 * datacenter IPs — curl from this VM gets "Empty reply from server"
 * (HTTP 000) after a successful TLS handshake, while a real browser
 * loads it fine. A Vercel function (also a datacenter IP) would almost
 * certainly fail the same way, so the FrontierForce portal (same data,
 * reachable by plain HTTP) is the usable source.
 *
 * WHY NOT the iframe route for FrontierForce: it blocks framing —
 * X-Frame-Options: SAMEORIGIN + CSP frame-ancestors allowlist that does
 * NOT include message-express.vercel.app. This function sidesteps that
 * entirely by taking data, not the page.
 *
 * GUARDS (this is an UNOFFICIAL, undocumented source — see README):
 * - Number validated to 10-13 digits before any fetch (SkyNet waybills
 *   are 12 digits). Anything else -> 400, no upstream call.
 * - Upstream response capped at 2 MB and 8 s (Vercel Hobby 10 s limit).
 *   This matters: for a pathological input (e.g. 000000000000) the
 *   backend returns a runaway dump (observed 37 MB / ~17,000 event
 *   blocks, including other shipments' data). The cap + the cn check
 *   below stop that from ever reaching the visitor.
 * - The page's own consignment number ($(".cn").html("...")) must equal
 *   the requested number, otherwise the result is discarded.
 * - Events capped at 50, newest first (the page order).
 * - The summary fallback only accepts entries whose TrackingNumber
 *   exactly equals the requested number.
 *
 * Response shape (200, ok:true):
 *   { ok, trackingNumber, carrier: "skynet", status, statusLabelAr,
 *     delivered, deliveredDate, events: [{ datetime, displayDate,
 *     displayTime, event, eventAr, location, notes }] }
 * Errors: { ok:false, code } — invalid_number (400), not_found (200),
 * unavailable (503, upstream down), upstream_error (502).
 */

// Node 18+ on Vercel provides a global fetch.
const FF_BASE = 'https://tracking.frontierforce.com';
const UPSTREAM_TIMEOUT_MS = 8000; // stay inside Vercel Hobby's 10s limit
const MAX_UPSTREAM_BYTES = 2 * 1024 * 1024; // 2 MB cap (pathological dump guard)
const MAX_EVENTS = 50;

const AR_EVENT = {
  delivered: 'تم التسليم',
  'out for delivery': 'الشحنة خرجت للتسليم',
  'proof of delivery': 'تم التسليم',
  'in transit to destination': 'الشحنة في الطريق',
  'arrived hub': 'وصلت إلى المركز',
  'sorted to destination': 'تم الفرز إلى الوجهة',
  'customer contacted': 'تم التواصل مع العميل',
  'message sent to recipient': 'تم إرسال رسالة للمستلم',
  collection: 'تم الاستلام',
  'departed facility': 'غادرت المنشأة',
  'arrived facility': 'وصلت إلى المنشأة',
};

const MONTHS = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6,
  Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

function unescapeJs(s) {
  return String(s == null ? '' : s)
    .replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

function toIso(displayDate, displayTime) {
  // "26 Oct 2026" + "09:10 AM" -> "2026-10-26T09:10:00" (naive local time)
  const m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec((displayDate || '').trim());
  if (!m || !MONTHS[m[2]]) return null;
  const t = /^(\d{1,2}):(\d{2})\s*([AP]M)$/i.exec((displayTime || '').trim());
  let hh = 0; let mm = 0;
  if (t) {
    hh = parseInt(t[1], 10); mm = parseInt(t[2], 10);
    if (/pm/i.test(t[3]) && hh < 12) hh += 12;
    if (/am/i.test(t[3]) && hh === 12) hh = 0;
  }
  const pad = (n) => String(n).padStart(2, '0');
  return `${m[3]}-${pad(MONTHS[m[2]])}-${pad(parseInt(m[1], 10))}T${pad(hh)}:${pad(mm)}:00`;
}

// Parse the server-rendered event blocks out of the FrontierForce results
// page HTML. Returns { cn, events } — events newest first (page order).
function parseSkynetHtml(html) {
  const cnMatch = html.match(/\$\("\.cn"\)\.html\("([^"]+)"\)/);
  const cn = cnMatch ? cnMatch[1] : null;
  const events = [];
  const re = /var TrackingEventName = "([^"]*)";[\s\S]{0,1200}?var TrackingLocation = "([^"]*)";[\s\S]{0,5000}?<span class="text14 t-faded-1">(\d{1,2} [A-Za-z]{3} \d{4})<\/span>[\s\S]{0,400}?<span class="text14 t-faded-1 event-time">([^<]*)<\/span>/g;
  let m;
  while ((m = re.exec(html)) !== null && events.length < MAX_EVENTS) {
    const segment = html.slice(m.index, re.lastIndex);
    const notesMatch = segment.match(/var TrackingNotes = "([^"]*)"/);
    const event = unescapeJs(m[1]).trim();
    const location = unescapeJs(m[2]).trim();
    const displayDate = m[3].trim();
    const displayTime = m[4].trim();
    if (!event || !displayDate) continue;
    events.push({
      datetime: toIso(displayDate, displayTime),
      displayDate,
      displayTime,
      event,
      eventAr: AR_EVENT[event.toLowerCase()] || event,
      location,
      notes: notesMatch ? unescapeJs(notesMatch[1]).trim() : '',
    });
  }
  return { cn, events };
}

function buildResult(number, html) {
  const { cn, events } = parseSkynetHtml(html);
  if (cn && cn !== number) return null; // page is for another number — discard
  if (!cn && events.length === 0) return null;
  if (events.length === 0) return null;
  const latest = events[0];
  const delivered = /^(delivered|proof of delivery)$/i.test(latest.event);
  return {
    ok: true,
    trackingNumber: number,
    carrier: 'skynet',
    status: latest.event,
    statusLabelAr: latest.eventAr,
    delivered,
    deliveredDate: delivered ? latest.datetime : null,
    events,
  };
}

// Fallback: latest event only, via the JSON summary endpoint.
async function fetchSummary(number, fetchFn) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  try {
    const res = await fetchFn(`${FF_BASE}/go/plm-tracking_search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `action=gettrack-summary&cn=${encodeURIComponent(number)}&stid=skynet`,
      signal: controller.signal,
    });
    if (res.status !== 200) return null;
    const data = await res.json();
    const list = (data && Array.isArray(data.TrackSummary)) ? data.TrackSummary : [];
    const hit = list.find((e) => e && e.TrackingNumber === number && e.TrackingEventName);
    if (!hit) return null;
    const ev = {
      datetime: toIso(hit.TrackingDisplayDate, hit.TrackingDisplayTime),
      displayDate: hit.TrackingDisplayDate || '',
      displayTime: hit.TrackingDisplayTime || '',
      event: hit.TrackingEventName,
      eventAr: AR_EVENT[String(hit.TrackingEventName).toLowerCase()] || hit.TrackingEventName,
      location: hit.TrackingLocation || '',
      notes: hit.TrackingNotes || '',
    };
    const delivered = /^(delivered|proof of delivery)$/i.test(ev.event);
    return {
      ok: true,
      trackingNumber: number,
      carrier: 'skynet',
      status: ev.event,
      statusLabelAr: ev.eventAr,
      delivered,
      deliveredDate: delivered ? ev.datetime : null,
      events: [ev],
      summaryOnly: true,
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Fetch with a hard byte cap (aborts before a runaway dump is buffered).
async function fetchCapped(url, fetchFn) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);
  let res;
  try {
    res = await fetchFn(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MessageExpress-Tracking/1.0)' },
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
  const len = res.headers && res.headers.get ? Number(res.headers.get('content-length') || 0) : 0;
  if (len > MAX_UPSTREAM_BYTES) {
    clearTimeout(timer);
    const err = new Error('upstream response too large');
    err.code = 'OVERSIZE';
    throw err;
  }
  try {
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > MAX_UPSTREAM_BYTES) {
          controller.abort();
          const err = new Error('upstream response too large');
          err.code = 'OVERSIZE';
          throw err;
        }
        chunks.push(value);
      }
      return { status: res.status, text: Buffer.concat(chunks).toString('utf-8') };
    }
    const text = await res.text();
    if (text.length > MAX_UPSTREAM_BYTES) {
      const err = new Error('upstream response too large');
      err.code = 'OVERSIZE';
      throw err;
    }
    return { status: res.status, text };
  } finally {
    clearTimeout(timer);
  }
}

async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');

  const fetchFn = global.fetch;
  const number = String((req.query && req.query.number) || '').trim();
  if (!/^\d{10,13}$/.test(number)) {
    return res.status(400).json({ ok: false, code: 'invalid_number' });
  }

  let page;
  try {
    page = await fetchCapped(
      `${FF_BASE}/go/plm-tracking?stid=skynet&cn=${encodeURIComponent(number)}`,
      fetchFn,
    );
  } catch (err) {
    return res.status(502).json({ ok: false, code: 'upstream_error' });
  }
  if (page.status !== 200) {
    return res.status(502).json({ ok: false, code: 'upstream_error' });
  }

  const result = buildResult(number, page.text);
  if (result) return res.status(200).json(result);

  // HTML parse yielded nothing usable — try the JSON summary (latest event).
  const summary = await fetchSummary(number, fetchFn);
  if (summary) return res.status(200).json(summary);

  return res.status(200).json({ ok: false, code: 'not_found', trackingNumber: number });
}

module.exports = handler;
module.exports.parseSkynetHtml = parseSkynetHtml;
module.exports.buildResult = buildResult;
module.exports.toIso = toIso;
