export type CarteKind = 'image' | 'pdf';

/** Une version de la carte stockée dans Vercel Blob (voir api/_lib/carte.ts). */
export interface CarteFile {
    url: string;
    pathname: string;
    size: number;
    uploadedAt: string;
    kind: CarteKind;
}

/**
 * Carte actuellement en ligne, ou `null` s'il faut afficher la carte intégrée au site
 * (aucune carte uploadée, API indisponible, ou serveur de dev sans `vercel dev`).
 */
export async function fetchCurrentCarte(signal?: AbortSignal): Promise<CarteFile | null> {
    try {
        const response = await fetch('/api/carte', { signal });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null;
        const data = (await response.json()) as { carte?: CarteFile | null };
        return data.carte ?? null;
    } catch {
        return null;
    }
}
