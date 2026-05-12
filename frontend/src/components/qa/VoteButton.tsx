'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronUp } from 'lucide-react';
import api, { type VoteTargetKind } from '@/lib/api';
import { cn } from '@/lib/utils';

interface VoteButtonProps {
	targetKind: VoteTargetKind;
	targetId: string;
	count: number;
	orientation?: 'vertical' | 'horizontal';
}

/**
 * Upvote toggle for a question or answer. The API toggles server-side and
 * returns the authoritative count + new state; we seed from the passed count
 * (per-user vote state isn't exposed on load, so the highlight reflects votes
 * cast in this session).
 */
export function VoteButton({
	targetKind,
	targetId,
	count,
	orientation = 'vertical'
}: VoteButtonProps) {
	const [voted, setVoted] = useState(false);
	const [localCount, setLocalCount] = useState(count);

	const toggle = useMutation({
		mutationFn: () => api.votes.toggle(targetKind, targetId),
		onSuccess: (res) => {
			setVoted(res.voted);
			setLocalCount(res.upvote_count);
		},
		onError: (err: Error) => toast.error(err.message || 'Vote failed')
	});

	const vertical = orientation === 'vertical';

	return (
		<button
			onClick={() => toggle.mutate()}
			disabled={toggle.isPending}
			aria-pressed={voted}
			title="Upvote"
			className={cn(
				'group inline-flex items-center justify-center rounded-full border transition-colors disabled:opacity-60',
				vertical ? 'flex-col gap-0.5 px-2 py-1.5' : 'gap-1 px-3 py-1',
				voted
					? 'border-primary/40 bg-primary/10 text-primary'
					: 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary'
			)}
		>
			<ChevronUp
				className={cn(
					'h-4 w-4 transition-transform',
					!voted && 'group-hover:-translate-y-0.5'
				)}
			/>
			<span className="text-sm font-medium tabular-nums">{localCount}</span>
		</button>
	);
}
