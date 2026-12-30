import { useAuth, useClerk } from '@clerk/react';
import { CheckCircle2, ExternalLink, FileText, ImageUp, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import carteOrigine from '../assets/carte.png';
import type { CarteFile } from '../lib/carte';
import {
    ACCEPTED_EXTENSIONS,
    ApiError,
    deleteCarte,
    fetchCartes,
    formatDate,
    formatSize,
    restoreCarte,
    uploadCarte,
    validateFile,
    type AdminCartes,
} from './api';
import { SetupNotice } from './SetupNotice';

const card = 'bg-white rounded-3xl border-2 border-[var(--color-pop-dark)] shadow-[6px_6px_0px_0px_var(--color-pop-dark)]';
const primaryButton =
    'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-bold border-2 border-[var(--color-pop-dark)] bg-[var(--color-pop-green)] text-white shadow-[3px_3px_0px_0px_var(--color-pop-dark)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_var(--color-pop-dark)] transition-all disabled:opacity-50 disabled:pointer-events-none';
const secondaryButton =
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-sm font-bold border-2 border-[var(--color-pop-dark)] text-[var(--color-pop-dark)] bg-white hover:bg-[var(--color-pop-yellow)] transition-colors disabled:opacity-50 disabled:pointer-events-none';

const CartePreview = ({ carte, className = '' }: { carte: Pick<CarteFile, 'url' | 'kind'>; className?: string }) =>
    carte.kind === 'pdf' ? (
        <iframe src={carte.url} title="Aperçu de la carte" className={`w-full h-[480px] bg-white ${className}`} />
    ) : (
        <img src={carte.url} alt="Aperçu de la carte" className={`w-full h-auto object-contain bg-white ${className}`} />
    );

export const Dashboard = () => {
    const { getToken } = useAuth();
    const { signOut } = useClerk();

    const [data, setData] = useState<AdminCartes>();
    const [loadError, setLoadError] = useState<ApiError>();
    const [file, setFile] = useState<File>();
    const [filePreview, setFilePreview] = useState<string>();
    const [fileError, setFileError] = useState<string>();
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    // Le SDK peut encore émettre un « 100 % » après la fin de l'envoi : la progression est donc séparée de `uploading`.
    const [progress, setProgress] = useState(0);
    const [busyUrl, setBusyUrl] = useState<string>();
    const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string }>();
    const inputRef = useRef<HTMLInputElement>(null);

    const load = useCallback(async () => {
        try {
            setData(await fetchCartes(getToken));
            setLoadError(undefined);
        } catch (error) {
            setLoadError(error instanceof ApiError ? error : new ApiError(0, 'unknown', String(error)));
        }
    }, [getToken]);

    useEffect(() => {
        load();
    }, [load]);

    // Aperçu local du fichier choisi
    useEffect(() => {
        if (!file) return setFilePreview(undefined);
        const url = URL.createObjectURL(file);
        setFilePreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    useEffect(() => {
        if (!notice) return;
        const timer = setTimeout(() => setNotice(undefined), 7000);
        return () => clearTimeout(timer);
    }, [notice]);

    const pickFile = (picked?: File) => {
        if (!picked) return;
        const problem = validateFile(picked);
        setFileError(problem ?? undefined);
        setFile(problem ? undefined : picked);
    };

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDragging(false);
        pickFile(event.dataTransfer.files[0]);
    };

    const resetFile = () => {
        setFile(undefined);
        setFileError(undefined);
        if (inputRef.current) inputRef.current.value = '';
    };

    const publish = async () => {
        if (!file) return;
        setProgress(0);
        setUploading(true);
        try {
            await uploadCarte(getToken, file, setProgress);
            resetFile();
            await load();
            setNotice({ type: 'success', text: 'Nouvelle carte en ligne ! Elle apparaît sur le site d’ici une minute environ.' });
        } catch (error) {
            setNotice({ type: 'error', text: (error as Error).message });
        } finally {
            setUploading(false);
        }
    };

    const restore = async (carte: CarteFile) => {
        setBusyUrl(carte.url);
        try {
            await restoreCarte(getToken, carte.url);
            await load();
            setNotice({ type: 'success', text: 'Cette version est de nouveau en ligne (visible sur le site d’ici une minute).' });
        } catch (error) {
            setNotice({ type: 'error', text: (error as Error).message });
        } finally {
            setBusyUrl(undefined);
        }
    };

    const remove = async (carte: CarteFile, isCurrent: boolean) => {
        const hasPrevious = (data?.history.length ?? 0) > 0;
        const message = isCurrent
            ? hasPrevious
                ? 'Retirer la carte en ligne ? La version précédente reprendra sa place.'
                : 'Retirer la carte en ligne ? Le site affichera de nouveau la carte d’origine.'
            : 'Supprimer définitivement cette ancienne version ?';
        if (!window.confirm(message)) return;

        setBusyUrl(carte.url);
        try {
            await deleteCarte(getToken, carte.url);
            await load();
            setNotice({ type: 'success', text: isCurrent ? 'Carte retirée.' : 'Version supprimée.' });
        } catch (error) {
            setNotice({ type: 'error', text: (error as Error).message });
        } finally {
            setBusyUrl(undefined);
        }
    };

    if (loadError?.status === 403) {
        return (
            <SetupNotice title="Accès refusé" message="Ce compte n’a pas accès à l’espace admin de Blossom. Connecte-toi avec l’adresse autorisée.">
                <button type="button" className={secondaryButton} onClick={() => signOut()}>
                    Changer de compte
                </button>
            </SetupNotice>
        );
    }

    if (loadError && !data) {
        const setup = loadError.code === 'auth_not_configured' || loadError.code === 'blob_not_configured';
        return (
            <SetupNotice title={setup ? 'Configuration incomplète' : 'Impossible de charger la carte'} message={loadError.message}>
                <button type="button" className={secondaryButton} onClick={load}>
                    <RotateCcw size={14} /> Réessayer
                </button>
            </SetupNotice>
        );
    }

    if (!data) {
        return (
            <div className="flex justify-center py-24">
                <Loader2 className="animate-spin text-[var(--color-pop-dark)]" size={32} aria-label="Chargement" />
            </div>
        );
    }

    return (
        <main className="max-w-5xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-10">
            <div>
                <h1 className="text-4xl md:text-5xl font-serif text-[var(--color-pop-dark)]">La Carte</h1>
                <p className="mt-2 text-[var(--color-pop-dark)]/70">
                    Mets en ligne une nouvelle image (ou un PDF) de la carte : elle remplace celle affichée dans la section « La Carte » du site.
                </p>
            </div>

            {/* Nouvelle carte */}
            <section className={`${card} p-6 md:p-8`}>
                <h2 className="text-2xl font-serif text-[var(--color-pop-dark)] mb-4">Mettre en ligne une nouvelle carte</h2>

                {!file ? (
                    <label
                        onDragOver={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                        className={`flex flex-col items-center justify-center gap-3 text-center rounded-2xl border-2 border-dashed px-6 py-12 cursor-pointer transition-colors ${
                            dragging
                                ? 'border-[var(--color-pop-green)] bg-[var(--color-pop-green)]/10'
                                : 'border-[var(--color-pop-dark)]/40 bg-[var(--color-pop-cream)] hover:border-[var(--color-pop-dark)]'
                        }`}
                    >
                        <ImageUp size={40} className="text-[var(--color-pop-green)]" />
                        <span className="font-bold text-[var(--color-pop-dark)]">Glisse le fichier ici ou clique pour le choisir</span>
                        <span className="text-sm text-[var(--color-pop-dark)]/60">JPG, PNG, WebP, AVIF ou PDF · 25 Mo maximum</span>
                        <input
                            ref={inputRef}
                            type="file"
                            accept={ACCEPTED_EXTENSIONS}
                            className="sr-only"
                            onChange={(event) => pickFile(event.target.files?.[0])}
                        />
                    </label>
                ) : (
                    <div className="space-y-4">
                        <div className="rounded-2xl overflow-hidden border-2 border-[var(--color-pop-dark)]">
                            {filePreview && (
                                <CartePreview carte={{ url: filePreview, kind: file.type === 'application/pdf' ? 'pdf' : 'image' }} />
                            )}
                        </div>
                        <p className="text-sm text-[var(--color-pop-dark)]/70">
                            <span className="font-bold text-[var(--color-pop-dark)]">{file.name}</span> · {formatSize(file.size)}
                        </p>
                        {uploading && (
                            <div className="h-3 rounded-full bg-[var(--color-pop-cream)] border border-[var(--color-pop-dark)] overflow-hidden" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
                                <div className="h-full bg-[var(--color-pop-green)] transition-all" style={{ width: `${progress}%` }} />
                            </div>
                        )}
                        <div className="flex flex-wrap gap-3">
                            <button type="button" className={primaryButton} onClick={publish} disabled={uploading}>
                                {uploading ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                                {uploading ? `Envoi… ${Math.round(progress)} %` : 'Publier cette carte'}
                            </button>
                            <button type="button" className={secondaryButton} onClick={resetFile} disabled={uploading}>
                                <X size={14} /> Annuler
                            </button>
                        </div>
                    </div>
                )}
                {fileError && <p className="mt-3 text-sm font-bold text-red-700">{fileError}</p>}
            </section>

            {/* Carte en ligne */}
            <section className={`${card} p-6 md:p-8`}>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                        <h2 className="text-2xl font-serif text-[var(--color-pop-dark)]">Carte en ligne</h2>
                        <p className="text-sm text-[var(--color-pop-dark)]/70">
                            {data.current
                                ? `Mise en ligne le ${formatDate(data.current.uploadedAt)}`
                                : 'Carte d’origine, intégrée au site. Aucune nouvelle carte n’a encore été publiée.'}
                        </p>
                    </div>
                    {data.current && (
                        <div className="flex flex-wrap gap-2">
                            <a href={data.current.url} target="_blank" rel="noopener noreferrer" className={secondaryButton}>
                                Ouvrir <ExternalLink size={14} />
                            </a>
                            <button
                                type="button"
                                className={secondaryButton}
                                onClick={() => remove(data.current!, true)}
                                disabled={busyUrl !== undefined}
                            >
                                {busyUrl === data.current.url ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                                Retirer
                            </button>
                        </div>
                    )}
                </div>
                <div className="rounded-2xl overflow-hidden border-2 border-[var(--color-pop-dark)]">
                    <CartePreview carte={data.current ?? { url: carteOrigine, kind: 'image' }} />
                </div>
            </section>

            {/* Anciennes versions */}
            {data.history.length > 0 && (
                <section>
                    <h2 className="text-2xl font-serif text-[var(--color-pop-dark)] mb-1">Anciennes versions</h2>
                    <p className="text-sm text-[var(--color-pop-dark)]/70 mb-4">Tu peux remettre en ligne une ancienne carte à tout moment.</p>
                    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {data.history.map((carte) => (
                            <li key={carte.url} className={`${card} overflow-hidden flex flex-col`}>
                                <a href={carte.url} target="_blank" rel="noopener noreferrer" className="block aspect-[4/3] bg-[var(--color-pop-cream)] border-b-2 border-[var(--color-pop-dark)]">
                                    {carte.kind === 'image' ? (
                                        <img src={carte.url} alt="Ancienne carte" loading="lazy" className="w-full h-full object-cover object-top" />
                                    ) : (
                                        <span className="w-full h-full flex flex-col items-center justify-center gap-2 text-[var(--color-pop-dark)]">
                                            <FileText size={40} /> <span className="text-sm font-bold">PDF</span>
                                        </span>
                                    )}
                                </a>
                                <div className="p-4 flex flex-col gap-3 flex-1">
                                    <p className="text-sm text-[var(--color-pop-dark)]">
                                        <span className="font-bold">{formatDate(carte.uploadedAt)}</span>
                                        <br />
                                        <span className="text-[var(--color-pop-dark)]/60">{formatSize(carte.size)}</span>
                                    </p>
                                    <div className="mt-auto flex flex-wrap gap-2">
                                        <button type="button" className={secondaryButton} onClick={() => restore(carte)} disabled={busyUrl !== undefined}>
                                            {busyUrl === carte.url ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                                            Remettre en ligne
                                        </button>
                                        <button
                                            type="button"
                                            className={secondaryButton}
                                            onClick={() => remove(carte, false)}
                                            disabled={busyUrl !== undefined}
                                            aria-label="Supprimer cette version"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            <p className="text-xs text-center text-[var(--color-pop-dark)]/50">Compte connecté : {data.admin.email}</p>

            {notice && (
                <div
                    role="status"
                    className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-20 max-w-md w-[calc(100%-2rem)] px-5 py-4 rounded-2xl border-2 border-[var(--color-pop-dark)] shadow-[4px_4px_0px_0px_var(--color-pop-dark)] font-bold flex items-start gap-3 ${
                        notice.type === 'success' ? 'bg-[var(--color-pop-yellow)] text-[var(--color-pop-dark)]' : 'bg-red-100 text-red-800'
                    }`}
                >
                    <span className="flex-1">{notice.text}</span>
                    <button type="button" onClick={() => setNotice(undefined)} aria-label="Fermer">
                        <X size={18} />
                    </button>
                </div>
            )}
        </main>
    );
};
