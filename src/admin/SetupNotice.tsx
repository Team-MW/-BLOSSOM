import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

export const SetupNotice = ({ title, message, children }: { title: string; message: string; children?: ReactNode }) => (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-pop-pink)]">
        <div className="max-w-lg w-full bg-white rounded-3xl border-2 border-[var(--color-pop-dark)] shadow-[6px_6px_0px_0px_var(--color-pop-dark)] p-8 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[var(--color-pop-yellow)] border-2 border-[var(--color-pop-dark)] flex items-center justify-center">
                <AlertTriangle className="text-[var(--color-pop-dark)]" />
            </div>
            <h1 className="text-2xl font-serif text-[var(--color-pop-dark)] mb-3">{title}</h1>
            <p className="text-[var(--color-pop-dark)]/80">{message}</p>
            {children && <div className="mt-6">{children}</div>}
        </div>
    </div>
);
