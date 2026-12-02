// ==================== DHL tracking proxy ====================
// Vercel Serverless Function: GET /api/track-dhl?number=XXXXXXXXXX
// Calls the official DHL Shipment Tracking API (free plan) and returns a
// small, organised JSON the homepage renders as a timeline.
// The DHL API key lives ONLY in the Vercel env var DHL_API_KEY — it must
// never be shipped to the browser. Without a key the endpoint answers
// 503 { error: "not_configured" } and the homepage falls back to the old
// behaviour (confirmation modal + link to the DHL site).
// DHL API docs: GET https://api-eu.dhl.com/track/shipments
//   ?trackingNumber=<number> with header "DHL-API-Key: <key>".

function pickLocation(obj) {
  if (!obj || !obj.location || !obj.location.address) return "";
  return obj.location.address.addressLocality || "";
}

function pickEvent(e) {
  return {
    timestamp: e.timestamp || "",
    location: pickLocation(e),
    description: e.description || e.status || "",
  };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const number = String((req.query && req.query.number) || "")
    .trim()
    .toUpperCase();

  // DHL tracking numbers are alphanumeric; reject anything else so the
  // value can never be used to smuggle extra query parameters to DHL.
  if (!/^[A-Z0-9]{8,40}$/.test(number)) {
    res.status(400).json({ error: "invalid_number" });
    return;
  }

  const apiKey = process.env.DHL_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "not_configured" });
    return;
  }

  let upstream;
  try {
    upstream = await fetch(
      `https://api-eu.dhl.com/track/shipments?trackingNumber=${encodeURIComponent(number)}`,
      {
        headers: { "DHL-API-Key": apiKey, Accept: "application/json" },
      },
    );
  } catch (e) {
    res.status(502).json({ error: "carrier_error" });
    return;
  }

  if (upstream.status === 404) {
    res.status(404).json({ error: "not_found" });
    return;
  }
  if (!upstream.ok) {
    res.status(502).json({ error: "carrier_error", status: upstream.status });
    return;
  }

  let data;
  try {
    data = await upstream.json();
  } catch (e) {
    res.status(502).json({ error: "carrier_error" });
    return;
  }

  const shipment = (data.shipments && data.shipments[0]) || null;
  if (!shipment) {
    res.status(404).json({ error: "not_found" });
    return;
  }

  const status = shipment.status || {};
  res.status(200).json({
    number: shipment.id || number,
    service: shipment.service || "",
    origin: pickLocation(shipment.origin),
    destination: pickLocation(shipment.destination),
    status: {
      code: status.statusCode || "unknown",
      label: status.status || "",
      description: status.description || "",
      timestamp: status.timestamp || "",
      location: pickLocation(status),
    },
    estimatedDelivery: shipment.estimatedTimeOfDelivery || null,
    events: (shipment.events || []).map(pickEvent),
  });
};
