import { SignIn, UserButton, useAuth } from '@clerk/react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { Dashboard } from './Dashboard';

const Logo = () => (
    <div className="w-10 h-10 bg-[var(--color-pop-pink)] rounded-full flex items-center justify-center font-serif font-black text-[var(--color-pop-dark)] border-2 border-[var(--color-pop-dark)] shrink-0">
        B.
    </div>
);

export const AdminApp = () => {
    const { isLoaded, isSignedIn } = useAuth();

    if (!isLoaded) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--color-pop-pink)]">
                <Loader2 className="animate-spin text-[var(--color-pop-dark)]" size={32} aria-label="Chargement" />
            </div>
        );
    }

    if (!isSignedIn) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center gap-8 p-6 bg-[var(--color-pop-pink)]">
                <div className="flex items-center gap-3">
                    <Logo />
                    <div>
                        <p className="font-serif font-bold text-2xl text-[var(--color-pop-dark)] leading-none">Blossom</p>
                        <p className="text-sm font-bold uppercase tracking-widest text-[var(--color-pop-dark)]/70">Espace admin</p>
                    </div>
                </div>
                <SignIn routing="hash" />
                <a href="/" className="text-sm font-bold text-[var(--color-pop-dark)] underline underline-offset-4">
                    ← Retour au site
                </a>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--color-pop-cream)]">
            <header className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b-2 border-[var(--color-pop-dark)]">
                <div className="max-w-5xl mx-auto px-4 md:px-6 py-3 flex items-center gap-3">
                    <Logo />
                    <div className="mr-auto">
                        <p className="font-serif font-bold text-lg text-[var(--color-pop-dark)] leading-none">Blossom</p>
                        <p className="text-xs font-bold uppercase tracking-widest text-[var(--color-pop-dark)]/60">Espace admin</p>
                    </div>
                    <a
                        href="/#menu"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border-2 border-[var(--color-pop-dark)] text-[var(--color-pop-dark)] hover:bg-[var(--color-pop-yellow)] transition-colors"
                    >
                        Voir le site <ExternalLink size={14} />
                    </a>
                    <UserButton />
                </div>
            </header>
            <Dashboard />
        </div>
    );
};
