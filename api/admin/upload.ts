import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { requireAdmin } from '../_lib/auth.js';
import { ALLOWED_CONTENT_TYPES, CARTE_PREFIX, MAX_CARTE_SIZE, isBlobConfigured, json, kindFromPathname } from '../_lib/carte.js';

/**
 * POST /api/admin/upload
 * Délivre au navigateur un jeton d'upload temporaire vers Vercel Blob,
 * uniquement pour un admin connecté. Le fichier part ensuite directement
 * du navigateur vers le Blob store (pas de limite de 4,5 Mo des fonctions).
 */
export async function POST(request: Request): Promise<Response> {
    if (!isBlobConfigured()) {
        return json(
            { error: 'blob_not_configured', message: "Le stockage des fichiers (Vercel Blob) n'est pas configuré." },
            { status: 503 },
        );
    }

    let body: HandleUploadBody;
    try {
        body = (await request.json()) as HandleUploadBody;
    } catch {
        return json({ error: 'bad_request' }, { status: 400 });
    }

    if (body.type === 'blob.generate-client-token') {
        const admin = await requireAdmin(request);
        if (admin instanceof Response) return admin;
    }

    try {
        const result = await handleUpload({
            body,
            request,
            onBeforeGenerateToken: async (pathname) => {
                if (!pathname.startsWith(CARTE_PREFIX) || pathname.includes('..') || !kindFromPathname(pathname)) {
                    throw new Error('Nom de fichier non autorisé.');
                }
                return {
                    allowedContentTypes: ALLOWED_CONTENT_TYPES,
                    maximumSizeInBytes: MAX_CARTE_SIZE,
                    addRandomSuffix: true,
                };
            },
        });
        return json(result);
    } catch (error) {
        return json({ error: 'upload_refused', message: (error as Error).message }, { status: 400 });
    }
}
