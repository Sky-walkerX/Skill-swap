'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarPlus, Check, NotebookPen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import api, { type SessionResponse } from '@/lib/api';
import { availableActions, type SessionAction } from '@/lib/sessionActions';
import { PrepNotesEditor } from './PrepNotesEditor';

function statusBadge(status: SessionResponse['status']) {
	switch (status) {
		case 'proposed':
			return { label: 'Proposed', variant: 'secondary' as const, className: '' };
		case 'accepted':
			return { label: 'Confirmed', variant: 'default' as const, className: '' };
		case 'completed':
			return {
				label: 'Completed',
				variant: 'outline' as const,
				className: 'border-success/40 text-success'
			};
		default:
			return {
				label: 'Cancelled',
				variant: 'outline' as const,
				className: 'text-muted-foreground'
			};
	}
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

interface SessionCardProps {
	session: SessionResponse;
	viewerId: string;
	swapId: string;
	peerName: string;
}

export function SessionCard({ session, viewerId, swapId, peerName }: SessionCardProps) {
	const queryClient = useQueryClient();
	const [notesOpen, setNotesOpen] = useState(false);

	const meta = statusBadge(session.status);
	const { date, time } = formatRange(session.scheduled_start, session.scheduled_end);
	const actions = availableActions(session, viewerId);
	const isProposer = session.proposer_id === viewerId;

	const run = useMutation({
		mutationFn: (a: SessionAction) => {
			if (a === 'accept') return api.sessions.accept(session.session_id);
			if (a === 'complete') return api.sessions.complete(session.session_id);
			return api.sessions.cancel(session.session_id);
		},
		onSuccess: (_data, a) => {
			queryClient.invalidateQueries({ queryKey: ['sessions', swapId] });
			toast.success(
				a === 'accept'
					? 'Session accepted'
					: a === 'complete'
						? 'Session marked complete'
						: 'Session cancelled'
			);
		},
		onError: (err: Error) => toast.error(err.message || 'Action failed')
	});

	const cancelLabel = session.status === 'proposed' && !isProposer ? 'Decline' : 'Cancel';
	const showCalendar = session.status === 'accepted';
	const showNotes = session.status !== 'cancelled';
	const calTitle = `SkillSwap session with ${peerName}`;

	return (
		<div className="rounded-xl border border-border bg-card p-4 shadow-xs">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="font-medium">{date}</p>
					<p className="text-sm text-muted-foreground">{time}</p>
				</div>
				<Badge variant={meta.variant} className={meta.className}>
					{session.status === 'completed' && <Check className="h-3 w-3" />}
					{meta.label}
				</Badge>
			</div>

			{session.status === 'proposed' && (
				<p className="mt-2 text-xs text-muted-foreground">
					{isProposer
						? `Waiting for ${peerName} to accept`
						: `${peerName} proposed this time`}
				</p>
			)}

			{actions.length > 0 && (
				<div className="mt-3 flex flex-wrap gap-2">
					{actions.includes('accept') && (
						<Button
							size="sm"
							variant="brand"
							disabled={run.isPending}
							onClick={() => run.mutate('accept')}
						>
							Accept
						</Button>
					)}
					{actions.includes('complete') && (
						<Button
							size="sm"
							variant="default"
							disabled={run.isPending}
							onClick={() => run.mutate('complete')}
						>
							Mark complete
						</Button>
					)}
					{actions.includes('cancel') && (
						<Button
							size="sm"
							variant="outline"
							disabled={run.isPending}
							onClick={() => run.mutate('cancel')}
						>
							{cancelLabel}
						</Button>
					)}
				</div>
			)}

			{(showCalendar || showNotes) && (
				<div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border/60 pt-3">
					{showCalendar && (
						<>
							<a
								href={api.sessions.googleCalendarUrl(session, { title: calTitle })}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
							>
								<CalendarPlus className="h-3.5 w-3.5" /> Google Calendar
							</a>
							<a
								href={api.sessions.outlookCalendarUrl(session, { title: calTitle })}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
							>
								<CalendarPlus className="h-3.5 w-3.5" /> Outlook
							</a>
						</>
					)}
					{showNotes && (
						<button
							onClick={() => setNotesOpen((v) => !v)}
							className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
						>
							<NotebookPen className="h-3.5 w-3.5" />{' '}
							{notesOpen ? 'Hide notes' : 'Prep notes'}
						</button>
					)}
				</div>
			)}

			{showNotes && notesOpen && (
				<PrepNotesEditor key={session.session_id} sessionId={session.session_id} />
			)}
		</div>
	);
}
