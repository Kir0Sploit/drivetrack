/**
 * Serverless proxy for the Google Routes/Directions API (Vercel Edge function).
 * Keeps the server key private and avoids client CORS limits.
 *
 * GET /api/directions?origin=lat,lng&destination=lat,lng&mode=driving
 */

export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!key) {
    return json({ error: 'GOOGLE_MAPS_SERVER_KEY not configured' }, 500);
  }

  const { searchParams } = new URL(req.url);
  const origin = searchParams.get('origin');
  const destination = searchParams.get('destination');
  if (!origin || !destination) {
    return json({ error: 'origin and destination required' }, 400);
  }

  const upstream = new URL('https://maps.googleapis.com/maps/api/directions/json');
  upstream.searchParams.set('origin', origin);
  upstream.searchParams.set('destination', destination);
  upstream.searchParams.set('mode', searchParams.get('mode') ?? 'driving');
  upstream.searchParams.set('region', 'my');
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
