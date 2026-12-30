import { upload } from '@vercel/blob/client';
import type { CarteFile } from '../lib/carte';

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];
export const ACCEPTED_EXTENSIONS = '.jpg,.jpeg,.png,.webp,.avif,.pdf';
export const MAX_SIZE = 25 * 1024 * 1024;

export interface AdminCartes {
    current: CarteFile | null;
    history: CarteFile[];
    admin: { email: string };
}

export class ApiError extends Error {
    readonly status: number;
    readonly code: string;

    constructor(status: number, code: string, message: string) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

type GetToken = () => Promise<string | null>;

async function request<T>(getToken: GetToken, method: string, body?: unknown): Promise<T> {
    const token = await getToken();
    if (!token) throw new ApiError(401, 'unauthenticated', 'Connexion requise.');

    let response: Response;
    try {
        response = await fetch('/api/admin/carte', {
            method,
            headers: {
                Authorization: `Bearer ${token}`,
                ...(body ? { 'Content-Type': 'application/json' } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new ApiError(0, 'network', 'Impossible de joindre le serveur. Vérifie ta connexion.');
    }

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;
    if (!response.ok || !data) {
        throw new ApiError(
            response.status,
            data?.error ?? 'unknown',
            data?.message ?? `Erreur inattendue du serveur (${response.status}).`,
        );
    }
    return data as T;
}

export const fetchCartes = (getToken: GetToken) => request<AdminCartes>(getToken, 'GET');

export const restoreCarte = (getToken: GetToken, url: string) =>
    request<{ current: CarteFile }>(getToken, 'POST', { url });

export const deleteCarte = (getToken: GetToken, url: string) =>
    request<{ deleted: string }>(getToken, 'DELETE', { url });

/** Problème bloquant avec le fichier choisi, ou null s'il est valide. */
export function validateFile(file: File): string | null {
    if (!ACCEPTED_TYPES.includes(file.type)) {
        return 'Format non accepté : choisis une image JPG, PNG, WebP, AVIF ou un PDF.';
    }
    if (file.size > MAX_SIZE) {
        return `Fichier trop lourd (${formatSize(file.size)}). Maximum : ${formatSize(MAX_SIZE)}.`;
    }
    return null;
}

function slugify(name: string): string {
    const dot = name.lastIndexOf('.');
    const base = (dot > 0 ? name.slice(0, dot) : name)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
    const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
    return `${base || 'carte'}.${ext}`;
}

/** Envoie le fichier directement du navigateur vers Vercel Blob. Il devient la carte en ligne. */
export async function uploadCarte(getToken: GetToken, file: File, onProgress: (percent: number) => void) {
    const token = await getToken();
    if (!token) throw new ApiError(401, 'unauthenticated', 'Connexion requise.');

    try {
        return await upload(`carte/${Date.now()}-${slugify(file.name)}`, file, {
            access: 'public',
            handleUploadUrl: '/api/admin/upload',
            headers: { Authorization: `Bearer ${token}` },
            contentType: file.type,
            multipart: file.size > 5 * 1024 * 1024,
            onUploadProgress: ({ percentage }) => onProgress(percentage),
        });
    } catch (error) {
        throw new ApiError(0, 'upload_failed', `L'envoi a échoué : ${(error as Error).message}`);
    }
}

export function formatSize(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
    return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
}

const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' });

export function formatDate(iso: string): string {
    return dateFormatter.format(new Date(iso));
}
