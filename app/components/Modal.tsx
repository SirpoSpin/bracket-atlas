"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
    isOpen: boolean;
    title: string;
    children: ReactNode;
    onClose: () => void;
}

export default function Modal({
    isOpen,
    title,
    children,
    onClose,
}: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const onCloseRef = useRef(onClose);
    const titleId = useId();

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!isOpen || !dialog) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                onCloseRef.current();
            }
        };
        document.addEventListener("keydown", handleKeyDown, true);

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            document.removeEventListener("keydown", handleKeyDown, true);
            if (dialog.open) {
                dialog.close();
            }
        };
    }, [isOpen]);

    if (!isOpen) {
        return null;
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onClick={(event) => {
                if (event.target === dialogRef.current) {
                    onClose();
                }
            }}
            className="fixed inset-0 m-0 flex h-full w-full max-h-full max-w-full items-center justify-center border-0 bg-transparent p-4 text-white backdrop:bg-black/70"
        >
            <section className="w-full max-w-md rounded-xl border border-[#57ff89]/30 bg-[#072448] p-6 shadow-2xl">
                <header className="flex items-center justify-between gap-4">
                    <h2 id={titleId} className="text-xl font-bold text-[#57ff89]">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close dialog"
                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                    >
                        <X aria-hidden="true" size={18} />
                    </button>
                </header>
                <div className="mt-4 text-sm leading-relaxed text-white/80">
                    {children}
                </div>
                <div className="mt-6 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-[#57ff89] px-4 py-2 text-sm font-medium text-[#57ff89] transition-colors hover:bg-[#57ff89]/10"
                    >
                        Close
                    </button>
                </div>
            </section>
        </dialog>
    );
}
