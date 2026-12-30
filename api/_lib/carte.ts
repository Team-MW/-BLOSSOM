import { list } from '@vercel/blob';

/** Dossier du Blob store où sont rangées toutes les versions de la carte. */
export const CARTE_PREFIX = 'carte/';

/** Taille maximale d'un fichier de carte (25 Mo). */
export const MAX_CARTE_SIZE = 25 * 1024 * 1024;

export const ALLOWED_CONTENT_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'application/pdf',
];

const EXTENSION_KIND: Record<string, CarteKind> = {
    jpg: 'image',
    jpeg: 'image',
    png: 'image',
    webp: 'image',
    avif: 'image',
    pdf: 'pdf',
};

export type CarteKind = 'image' | 'pdf';

export interface CarteFile {
    url: string;
    pathname: string;
    size: number;
    uploadedAt: string;
    kind: CarteKind;
}

export function isBlobConfigured(): boolean {
    return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function kindFromPathname(pathname: string): CarteKind | null {
    const ext = pathname.split('.').pop()?.toLowerCase() ?? '';
    return EXTENSION_KIND[ext] ?? null;
}

/** Toutes les versions de la carte, de la plus récente à la plus ancienne. La première est celle en ligne. */
export async function listCartes(): Promise<CarteFile[]> {
    const files: CarteFile[] = [];
    let cursor: string | undefined;

    do {
        const page = await list({ prefix: CARTE_PREFIX, cursor, limit: 1000 });
        for (const blob of page.blobs) {
            const kind = kindFromPathname(blob.pathname);
            if (!kind) continue;
            files.push({
                url: blob.url,
                pathname: blob.pathname,
                size: blob.size,
                uploadedAt: new Date(blob.uploadedAt).toISOString(),
                kind,
            });
        }
        cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);

    return files.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export function json(data: unknown, init: ResponseInit = {}): Response {
    const headers = new Headers(init.headers);
    headers.set('Content-Type', 'application/json; charset=utf-8');
    if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store');
    return new Response(JSON.stringify(data), { ...init, headers });
}
