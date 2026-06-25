'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, CheckCircle2, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import api, { getPhotoUrl, type Answer } from '@/lib/api';
import { cn } from '@/lib/utils';
import { VoteButton } from './VoteButton';

function timeAgo(iso: string): string {
	const diff = Date.now() - new Date(iso).getTime();
	const mins = Math.floor(diff / 60000);
	if (mins < 1) return 'just now';
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	const days = Math.floor(hrs / 24);
	if (days < 30) return `${days}d ago`;
	return new Date(iso).toLocaleDateString();
}

interface AnswerItemProps {
	answer: Answer;
	questionId: string;
	viewerId?: string;
	isAsker: boolean;
	accepted: boolean;
}

export function AnswerItem({ answer, questionId, viewerId, isAsker, accepted }: AnswerItemProps) {
	const queryClient = useQueryClient();
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(answer.body);

	const isOwner = answer.author_id === viewerId;
	const invalidate = () => queryClient.invalidateQueries({ queryKey: ['question', questionId] });

	const accept = useMutation({
		mutationFn: () => api.answers.accept(answer.answer_id),
		onSuccess: () => {
			invalidate();
			toast.success('Answer accepted');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not accept')
	});

	const save = useMutation({
		mutationFn: () => api.answers.update(answer.answer_id, draft.trim()),
		onSuccess: () => {
			invalidate();
			setEditing(false);
			toast.success('Answer updated');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not update')
	});

	const remove = useMutation({
		mutationFn: () => api.answers.delete(answer.answer_id),
		onSuccess: () => {
			invalidate();
			toast.success('Answer deleted');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not delete')
	});

	return (
		<div
			className={cn(
				'flex gap-4 rounded-xl border p-5',
				accepted ? 'border-success/40 bg-success/5' : 'border-border bg-card'
			)}
		>
			<div className="flex shrink-0 flex-col items-center gap-2">
				<VoteButton
					targetKind="answer"
					targetId={answer.answer_id}
					count={answer.upvote_count}
				/>
				{accepted && (
					<span title="Accepted answer">
						<CheckCircle2 className="h-5 w-5 text-success" />
					</span>
				)}
			</div>

			<div className="min-w-0 flex-1">
				{accepted && (
					<Badge variant="outline" className="mb-2 border-success/40 text-success">
						<Check className="h-3 w-3" />
						Accepted
					</Badge>
				)}

				{editing ? (
					<div className="space-y-2">
						<textarea
							value={draft}
							onChange={(e) => setDraft(e.target.value)}
							rows={4}
							className="border-input flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
						/>
						<div className="flex justify-end gap-2">
							<Button
								size="sm"
								variant="ghost"
								onClick={() => {
									setEditing(false);
									setDraft(answer.body);
								}}
							>
								Cancel
							</Button>
							<Button
								size="sm"
								variant="brand"
								disabled={save.isPending || draft.trim().length < 2}
								onClick={() => save.mutate()}
							>
								{save.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
								Save
							</Button>
						</div>
					</div>
				) : (
					<p className="whitespace-pre-wrap text-sm text-foreground/90">{answer.body}</p>
				)}

				<div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
					<Link
						href={`/profile/${answer.author_id}`}
						className="flex items-center gap-1.5 hover:text-foreground"
					>
						<Avatar
							src={getPhotoUrl(answer.author_id)}
							alt="Author"
							fallback="U"
							className="h-5 w-5"
						/>
						{answer.author_id === viewerId ? 'You' : 'Member'}
					</Link>
					<span>· {timeAgo(answer.created_at)}</span>

					<div className="ml-auto flex items-center gap-1">
						{isAsker && !accepted && (
							<Button
								size="sm"
								variant="outline"
								disabled={accept.isPending}
								onClick={() => accept.mutate()}
							>
								<Check className="h-3.5 w-3.5" />
								Accept
							</Button>
						)}
						{isOwner && !editing && (
							<>
								<button
									onClick={() => setEditing(true)}
									className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
									title="Edit"
								>
									<Pencil className="h-3.5 w-3.5" />
								</button>
								<button
									onClick={() => remove.mutate()}
									disabled={remove.isPending}
									className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
									title="Delete"
								>
									<Trash2 className="h-3.5 w-3.5" />
								</button>
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
