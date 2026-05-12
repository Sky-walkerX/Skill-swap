'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ModalProps {
	open: boolean;
	onClose: () => void;
	title?: React.ReactNode;
	description?: React.ReactNode;
	children: React.ReactNode;
	className?: string;
}

/**
 * Lightweight centered modal. The project has no Radix Dialog, so this is a
 * minimal accessible substitute: Escape to close, backdrop click to dismiss,
 * scroll-lock while open. Match `ui/` primitive conventions.
 */
export function Modal({ open, onClose, title, description, children, className }: ModalProps) {
	React.useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		document.addEventListener('keydown', onKey);
		const prev = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		return () => {
			document.removeEventListener('keydown', onKey);
			document.body.style.overflow = prev;
		};
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center"
			role="dialog"
			aria-modal="true"
		>
			<div
				className="absolute inset-0 bg-foreground/40 backdrop-blur-sm animate-fade-in"
				onClick={onClose}
			/>
			<div
				className={cn(
					'relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-border bg-card p-6 shadow-2xl animate-fade-in-up',
					className
				)}
			>
				<button
					onClick={onClose}
					className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
					aria-label="Close"
				>
					<X className="h-4 w-4" />
				</button>
				{title && (
					<h2 className="font-serif text-2xl leading-tight text-foreground">{title}</h2>
				)}
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
				<div className={title || description ? 'mt-5' : ''}>{children}</div>
			</div>
		</div>
	);
}
