'use client';

import Link from 'next/link';
import { Check, ChevronUp, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Question } from '@/lib/api';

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

interface QuestionCardProps {
	question: Question;
	skillName?: string;
}

export function QuestionCard({ question, skillName }: QuestionCardProps) {
	const solved = !!question.accepted_answer_id;

	return (
		<Link
			href={`/questions/${question.question_id}`}
			className="group flex gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-foreground/25"
		>
			{/* Stats rail */}
			<div className="flex shrink-0 flex-col items-center gap-3 pt-0.5 text-center text-xs text-muted-foreground">
				<div className="flex flex-col items-center">
					<ChevronUp className="h-4 w-4" />
					<span className="font-medium tabular-nums text-foreground">
						{question.upvote_count}
					</span>
					<span>votes</span>
				</div>
				<div
					className={
						solved
							? 'flex flex-col items-center rounded-md bg-success/10 px-1.5 py-1 text-success'
							: 'flex flex-col items-center'
					}
				>
					{solved ? <Check className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
					<span className="font-medium tabular-nums">{question.answer_count}</span>
					<span>{solved ? 'solved' : 'answers'}</span>
				</div>
			</div>

			{/* Body */}
			<div className="min-w-0 flex-1">
				<h3 className="font-serif text-xl leading-snug text-foreground transition-colors group-hover:text-primary">
					{question.title}
				</h3>
				<p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{question.body}</p>
				<div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
					{skillName && (
						<Badge variant="secondary" className="text-xs">
							{skillName}
						</Badge>
					)}
					<span>Asked {timeAgo(question.created_at)}</span>
				</div>
			</div>
		</Link>
	);
}
