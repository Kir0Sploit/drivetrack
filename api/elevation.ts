/**
 * Serverless proxy for the Google Maps Elevation API (Vercel Edge function).
 * The server key is read from GOOGLE_MAPS_SERVER_KEY and never sent to clients.
 *
 * GET /api/elevation?locations=lat,lng|lat,lng
 */

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) {
    return json({ error: 'GOOGLE_MAPS_SERVER_KEY not configured' }, 500);
  }

  const { searchParams } = new URL(req.url);
  const locations = searchParams.get('locations');
  if (!locations) {
    return json({ error: 'locations query param required' }, 400);
  }

  const upstream = new URL('https://maps.googleapis.com/maps/api/elevation/json');
  upstream.searchParams.set('locations', locations);
  upstream.searchParams.set('key', key);

  const res = await fetch(upstream.toString());
  const data: unknown = await res.json();
  return json(data, res.ok ? 200 : 502);
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });
}
