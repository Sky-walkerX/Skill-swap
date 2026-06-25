'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

/** yyyy-MM-ddThh:mm in local time, for <input type="datetime-local">. */
function toLocalInputValue(d: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ProposeSessionForm({ swapId, onDone }: { swapId: string; onDone: () => void }) {
	const queryClient = useQueryClient();
	const [start, setStart] = useState('');
	const [end, setEnd] = useState('');
	const [error, setError] = useState<string | null>(null);

	const minStart = toLocalInputValue(new Date());

	const propose = useMutation({
		mutationFn: () =>
			api.sessions.propose(swapId, {
				scheduled_start: new Date(start).toISOString(),
				scheduled_end: new Date(end).toISOString()
			}),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['sessions', swapId] });
			toast.success('Session proposed');
			onDone();
		},
		onError: (err: Error) => toast.error(err.message || 'Could not propose session')
	});

	const submit = () => {
		setError(null);
		if (!start || !end) {
			setError('Pick a start and end time.');
			return;
		}
		const s = new Date(start);
		const e = new Date(end);
		if (e <= s) {
			setError('End time must be after the start time.');
			return;
		}
		if (s.getTime() <= Date.now()) {
			setError('Start time must be in the future.');
			return;
		}
		propose.mutate();
	};

	return (
		<div className="space-y-3 rounded-xl border border-border bg-card p-4">
			<p className="font-serif text-lg leading-none">Propose a session</p>
			<div className="grid gap-3 sm:grid-cols-2">
				<label className="space-y-1 text-xs text-muted-foreground">
					Starts
					<input
						type="datetime-local"
						value={start}
						min={minStart}
						onChange={(e) => setStart(e.target.value)}
						className="block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
					/>
				</label>
				<label className="space-y-1 text-xs text-muted-foreground">
					Ends
					<input
						type="datetime-local"
						value={end}
						min={start || minStart}
						onChange={(e) => setEnd(e.target.value)}
						className="block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
					/>
				</label>
			</div>
			{error && <p className="text-xs text-destructive">{error}</p>}
			<div className="flex items-center justify-end gap-2">
				<Button size="sm" variant="ghost" onClick={onDone} disabled={propose.isPending}>
					Cancel
				</Button>
				<Button size="sm" variant="brand" onClick={submit} disabled={propose.isPending}>
					{propose.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
					Propose
				</Button>
			</div>
		</div>
	);
}
