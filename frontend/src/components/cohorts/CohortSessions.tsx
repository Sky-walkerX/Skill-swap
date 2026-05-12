'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarPlus, Loader2, Plus, Radio, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import api, { type CohortSession } from '@/lib/api';
import { CohortCall } from './CohortCall';

/** yyyy-MM-ddThh:mm in local time, for <input type="datetime-local">. */
function toLocalInputValue(d: Date): string {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const JOIN_GRACE_MS = 15 * 60 * 1000;

function windowState(s: CohortSession): 'live' | 'soon' | 'past' {
	const now = Date.now();
	const start = new Date(s.scheduled_start).getTime();
	const end = new Date(s.scheduled_end).getTime();
	if (now >= start - JOIN_GRACE_MS && now <= end + JOIN_GRACE_MS) return 'live';
	if (now < start) return 'soon';
	return 'past';
}

function formatRange(startISO: string, endISO: string) {
	const start = new Date(startISO);
	const end = new Date(endISO);
	const date = start.toLocaleDateString(undefined, {
		weekday: 'short',
		month: 'short',
		day: 'numeric'
	});
	const time = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
	return { date, time: `${time(start)} – ${time(end)}` };
}

interface CohortSessionsProps {
	cohortId: string;
	cohortTitle: string;
	isHost: boolean;
}

export function CohortSessions({ cohortId, cohortTitle, isHost }: CohortSessionsProps) {
	const queryClient = useQueryClient();
	const [adding, setAdding] = useState(false);
	const [start, setStart] = useState('');
	const [end, setEnd] = useState('');
	const [activeCall, setActiveCall] = useState<string | null>(null);

	const { data, isLoading } = useQuery({
		queryKey: ['cohort-sessions', cohortId],
		queryFn: () => api.cohorts.listSessions(cohortId)
	});

	const addSession = useMutation({
		mutationFn: () =>
			api.cohorts.addSession(
				cohortId,
				new Date(start).toISOString(),
				new Date(end).toISOString()
			),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['cohort-sessions', cohortId] });
			toast.success('Session scheduled');
			setAdding(false);
			setStart('');
			setEnd('');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not schedule session')
	});

	const sessions = (data?.sessions ?? [])
		.slice()
		.sort(
			(a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime()
		);
	const minStart = toLocalInputValue(new Date());

	return (
		<div className="space-y-3">
			<div className="flex items-center justify-between">
				<h2 className="font-serif text-xl text-foreground">Sessions</h2>
				{isHost && !adding && (
					<Button size="sm" variant="outline" onClick={() => setAdding(true)}>
						<Plus className="h-3.5 w-3.5" />
						Schedule
					</Button>
				)}
			</div>

			{isHost && adding && (
				<div className="space-y-3 rounded-xl border border-border bg-card p-4">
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
					<div className="flex items-center justify-end gap-2">
						<Button
							size="sm"
							variant="ghost"
							onClick={() => setAdding(false)}
							disabled={addSession.isPending}
						>
							Cancel
						</Button>
						<Button
							size="sm"
							variant="brand"
							disabled={
								addSession.isPending ||
								!start ||
								!end ||
								new Date(end) <= new Date(start)
							}
							onClick={() => addSession.mutate()}
						>
							{addSession.isPending && (
								<Loader2 className="h-3.5 w-3.5 animate-spin" />
							)}
							Schedule
						</Button>
					</div>
				</div>
			)}

			{isLoading ? (
				<p className="py-4 text-sm text-muted-foreground">Loading sessions…</p>
			) : sessions.length > 0 ? (
				<div className="space-y-2">
					{sessions.map((s) => {
						const state = windowState(s);
						const { date, time } = formatRange(s.scheduled_start, s.scheduled_end);
						return (
							<div
								key={s.cohort_session_id}
								className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"
							>
								<div className="min-w-0">
									<p className="flex items-center gap-2 font-medium">
										{date}
										{state === 'live' && (
											<Badge
												variant="outline"
												className="border-success/40 text-success"
											>
												<Radio className="h-3 w-3" />
												Live
											</Badge>
										)}
									</p>
									<p className="text-sm text-muted-foreground">{time}</p>
								</div>
								{state === 'live' ? (
									<Button
										size="sm"
										variant="brand"
										onClick={() => setActiveCall(s.cohort_session_id)}
									>
										<Video className="h-3.5 w-3.5" />
										Join call
									</Button>
								) : state === 'soon' ? (
									<span className="text-xs text-muted-foreground">
										Opens 15 min before
									</span>
								) : (
									<span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
										<CalendarPlus className="h-3.5 w-3.5" />
										Ended
									</span>
								)}
							</div>
						);
					})}
				</div>
			) : (
				<p className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
					No sessions scheduled yet.
				</p>
			)}

			{activeCall && (
				<CohortCall
					cohortSessionId={activeCall}
					title={cohortTitle}
					onClose={() => setActiveCall(null)}
				/>
			)}
		</div>
	);
}
