'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import api from '@/lib/api';
import { canProposeSession } from '@/lib/sessionActions';
import { SessionCard } from './SessionCard';
import { ProposeSessionForm } from './ProposeSessionForm';

interface SessionsDrawerProps {
	swapId: string;
	swapStatus: string;
	viewerId: string;
	peerName: string;
	open: boolean;
	onClose: () => void;
}

/**
 * Right slide-over panel listing a swap's sessions, with propose / accept /
 * cancel / complete and shared prep notes. Mounts inside the conversation view;
 * positioned below the fixed top nav (top-16) like the messages shell.
 */
export function SessionsDrawer({
	swapId,
	swapStatus,
	viewerId,
	peerName,
	open,
	onClose
}: SessionsDrawerProps) {
	const [proposing, setProposing] = useState(false);

	const { data, isLoading, isError } = useQuery({
		queryKey: ['sessions', swapId],
		queryFn: () => api.sessions.list(swapId),
		enabled: open && !!swapId
	});

	if (!open) return null;

	const sessions = [...(data?.sessions ?? [])].sort(
		(a, b) => new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime()
	);
	const canPropose = canProposeSession(swapStatus);

	return (
		<>
			<div
				className="fixed inset-x-0 bottom-0 top-16 z-40 bg-foreground/20 backdrop-blur-[1px]"
				onClick={onClose}
				aria-hidden
			/>

			<aside className="fixed bottom-0 right-0 top-16 z-50 flex w-full max-w-md flex-col border-l border-border bg-background shadow-xl duration-200 animate-in slide-in-from-right">
				<header className="flex items-center justify-between border-b border-border px-5 py-4">
					<div className="flex items-center gap-2">
						<CalendarClock className="h-5 w-5 text-primary" />
						<div>
							<h2 className="font-serif text-xl leading-none">Sessions</h2>
							<p className="mt-1 text-xs text-muted-foreground">with {peerName}</p>
						</div>
					</div>
					<Button
						variant="ghost"
						size="icon"
						onClick={onClose}
						aria-label="Close sessions"
					>
						<X className="h-5 w-5" />
					</Button>
				</header>

				<div className="flex-1 space-y-3 overflow-y-auto px-5 py-4" data-lenis-prevent>
					{canPropose && !proposing && (
						<Button
							variant="brand"
							className="w-full"
							onClick={() => setProposing(true)}
						>
							<CalendarClock className="h-4 w-4" /> Propose a session
						</Button>
					)}
					{canPropose && proposing && (
						<ProposeSessionForm swapId={swapId} onDone={() => setProposing(false)} />
					)}
					{!canPropose && (
						<p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
							{swapStatus === 'completed'
								? 'This swap is complete. Past sessions are shown below.'
								: 'Sessions can be scheduled once the swap is accepted.'}
						</p>
					)}

					{isLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-28 w-full rounded-xl" />
							<Skeleton className="h-28 w-full rounded-xl" />
						</div>
					) : isError ? (
						<p className="py-8 text-center text-sm text-muted-foreground">
							Couldn’t load sessions.
						</p>
					) : sessions.length === 0 ? (
						<div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-muted-foreground">
							<CalendarClock className="h-10 w-10 opacity-30" />
							<p className="text-sm">No sessions scheduled yet.</p>
							{canPropose && (
								<p className="text-xs">Propose a time to meet and swap skills.</p>
							)}
						</div>
					) : (
						sessions.map((s) => (
							<SessionCard
								key={s.session_id}
								session={s}
								viewerId={viewerId}
								swapId={swapId}
								peerName={peerName}
							/>
						))
					)}
				</div>
			</aside>
		</>
	);
}
