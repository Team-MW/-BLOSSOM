import { copy, del } from '@vercel/blob';
import { requireAdmin } from '../_lib/auth.js';
import { CARTE_PREFIX, isBlobConfigured, json, listCartes } from '../_lib/carte.js';

function blobNotConfigured(): Response {
    return json(
        { error: 'blob_not_configured', message: "Le stockage des fichiers (Vercel Blob) n'est pas configuré." },
        { status: 503 },
    );
}

async function readUrl(request: Request): Promise<string | null> {
    try {
        const body = (await request.json()) as { url?: unknown };
        return typeof body.url === 'string' ? body.url : null;
    } catch {
        return null;
    }
}

/** GET /api/admin/carte : carte en ligne + anciennes versions. */
export async function GET(request: Request): Promise<Response> {
    const admin = await requireAdmin(request);
    if (admin instanceof Response) return admin;
    if (!isBlobConfigured()) return blobNotConfigured();

    const [current = null, ...history] = await listCartes();
    return json({ current, history, admin: { email: admin.email } });
}

/** POST /api/admin/carte { url } : remet en ligne une ancienne version (copie qui devient la plus récente). */
export async function POST(request: Request): Promise<Response> {
    const admin = await requireAdmin(request);
    if (admin instanceof Response) return admin;
    if (!isBlobConfigured()) return blobNotConfigured();

    const url = await readUrl(request);
    const files = await listCartes();
    const source = files.find((file) => file.url === url);
    if (!source) {
        return json({ error: 'not_found', message: 'Version introuvable.' }, { status: 404 });
    }
    if (source === files[0]) {
        return json({ current: source });
    }

    const extension = source.pathname.split('.').pop();
    const restored = await copy(source.url, `${CARTE_PREFIX}${Date.now()}-restauration.${extension}`, {
        access: 'public',
        addRandomSuffix: true,
    });

    return json({ current: { ...source, url: restored.url, pathname: restored.pathname, uploadedAt: new Date().toISOString() } });
}

/** DELETE /api/admin/carte { url } : supprime une version. Si c'était celle en ligne, la précédente reprend sa place. */
export async function DELETE(request: Request): Promise<Response> {
    const admin = await requireAdmin(request);
    if (admin instanceof Response) return admin;
    if (!isBlobConfigured()) return blobNotConfigured();

    const url = await readUrl(request);
    const files = await listCartes();
    const target = files.find((file) => file.url === url);
    if (!target) {
        return json({ error: 'not_found', message: 'Version introuvable.' }, { status: 404 });
    }

    await del(target.url);
    return json({ deleted: target.url });
}
