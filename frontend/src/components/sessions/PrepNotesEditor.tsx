'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

/**
 * Shared, per-session prep notes with optimistic-concurrency saving.
 *
 * The server returns `updated_at` with the notes; we send it back as `If-Match`
 * on save. If someone else saved a newer revision in between, the backend
 * answers 409 and we surface a non-destructive "reload latest" prompt rather
 * than clobbering their edits.
 */
export function PrepNotesEditor({ sessionId }: { sessionId: string }) {
	const queryClient = useQueryClient();
	const { data, isLoading, refetch, isRefetching } = useQuery({
		queryKey: ['session-notes', sessionId],
		queryFn: () => api.sessions.getNotes(sessionId)
	});

	const [draft, setDraft] = useState('');
	const [savedValue, setSavedValue] = useState('');
	const baseRev = useRef<string | null>(null);
	const initialized = useRef(false);
	const [conflict, setConflict] = useState(false);

	useEffect(() => {
		if (data && !initialized.current) {
			initialized.current = true;
			setDraft(data.prep_notes ?? '');
			setSavedValue(data.prep_notes ?? '');
			baseRev.current = data.updated_at;
		}
	}, [data]);

	const save = useMutation({
		mutationFn: () => api.sessions.updateNotes(sessionId, draft, baseRev.current ?? undefined),
		onSuccess: (res) => {
			baseRev.current = res.updated_at;
			setSavedValue(draft);
			setConflict(false);
			queryClient.setQueryData(['session-notes', sessionId], res);
			toast.success('Notes saved');
		},
		onError: (err: Error) => {
			if ((err as { status?: number }).status === 409) {
				setConflict(true);
			} else {
				toast.error(err.message || 'Could not save notes');
			}
		}
	});

	const reload = async () => {
		const fresh = await refetch();
		if (fresh.data) {
			setDraft(fresh.data.prep_notes ?? '');
			setSavedValue(fresh.data.prep_notes ?? '');
			baseRev.current = fresh.data.updated_at;
			setConflict(false);
		}
	};

	const dirty = draft !== savedValue;

	if (isLoading) {
		return (
			<div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
				<Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading notes…
			</div>
		);
	}

	return (
		<div className="mt-3 space-y-2 border-t border-border/60 pt-3">
			<p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
				Shared prep notes
			</p>
			<textarea
				value={draft}
				onChange={(e) => setDraft(e.target.value)}
				rows={4}
				placeholder="Agenda, links, what to prepare…"
				className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
			/>

			{conflict && (
				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
					These notes changed since you opened them.{' '}
					<button onClick={reload} className="font-semibold underline underline-offset-2">
						Reload latest
					</button>{' '}
					— your unsaved edits will be discarded.
				</div>
			)}

			<div className="flex items-center justify-between">
				<span className="text-[11px] text-muted-foreground">
					{dirty ? 'Unsaved changes' : 'All changes saved'}
				</span>
				<Button
					size="sm"
					variant="brand"
					disabled={!dirty || save.isPending || isRefetching}
					onClick={() => save.mutate()}
				>
					{save.isPending ? (
						<Loader2 className="h-3.5 w-3.5 animate-spin" />
					) : (
						<Save className="h-3.5 w-3.5" />
					)}
					Save notes
				</Button>
			</div>
		</div>
	);
}
