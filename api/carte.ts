import { isBlobConfigured, json, listCartes } from './_lib/carte.js';

/**
 * GET /api/carte (public)
 * Renvoie la carte actuellement en ligne, ou `null` si aucune n'a été uploadée :
 * le site affiche alors l'image intégrée au code.
 * Mis en cache 60 s sur le CDN de Vercel.
 */
export async function GET(): Promise<Response> {
    const cacheHeaders = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' };

    if (!isBlobConfigured()) {
        return json({ carte: null }, { headers: cacheHeaders });
    }

    try {
        const [current] = await listCartes();
        return json({ carte: current ?? null }, { headers: cacheHeaders });
    } catch (error) {
        console.error('[api/carte] list failed', error);
        return json({ error: 'storage_error' }, { status: 502 });
    }
}
