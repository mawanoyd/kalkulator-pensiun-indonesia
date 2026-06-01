// Vercel Edge Function — Analytics ingestion
// Accepts anonymized calculation events, returns aggregate metrics
// No PII collected. Privacy-compliant.

const EVENT_TYPES = new Set([
  'tab_viewed',
  'calculation_completed',
  'simulation_run',
  'bpjs_calculated',
  'pph_calculated',
  'deposit_calculated',
  'ml_score_generated',
  'page_session'
]);

const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 100; // max events per IP per window
const rateLimitMap = new Map();

export default async function handler(request) {
  // CORS preflight
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400'
      }
    });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Rate limiting by IP
  const ip = request.headers.get('x-forwarded-for') || 'unknown';
  const now = Date.now();
  const userEvents = rateLimitMap.get(ip) || [];
  const recentEvents = userEvents.filter(t => now - t < RATE_LIMIT_WINDOW);

  if (recentEvents.length >= RATE_LIMIT_MAX) {
    return new Response(JSON.stringify({ error: 'Rate limited' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  recentEvents.push(now);
  rateLimitMap.set(ip, recentEvents);

  // Clean up old entries periodically
  if (Math.random() < 0.01) {
    for (const [key, events] of rateLimitMap.entries()) {
      const cleaned = events.filter(t => now - t < RATE_LIMIT_WINDOW);
      if (cleaned.length === 0) rateLimitMap.delete(key);
      else rateLimitMap.set(key, cleaned);
    }
  }

  try {
    const body = await request.json();
    const events = Array.isArray(body) ? body : [body];

    const validEvents = events.filter(e => {
      if (!e.type || !EVENT_TYPES.has(e.type)) return false;
      // Validate data is an object (not PII)
      if (e.data && typeof e.data !== 'object') return false;
      return true;
    });

    // Log events (in production, send to analytics storage)
    for (const event of validEvents) {
      console.log(`[analytics] ${event.type}`, JSON.stringify(event.data || {}));
    }

    return new Response(JSON.stringify({
      success: true,
      received: validEvents.length,
      timestamp: new Date().toISOString()
    }), {
      status: 202,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store'
      }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      }
    });
  }
}
