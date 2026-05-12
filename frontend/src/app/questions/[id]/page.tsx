'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import api, { getPhotoUrl } from '@/lib/api';
import { VoteButton } from '@/components/qa/VoteButton';
import { AnswerItem } from '@/components/qa/AnswerItem';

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

export default function QuestionDetailPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params);
	const router = useRouter();
	const queryClient = useQueryClient();
	const { user } = useAuth(true);

	const [answerBody, setAnswerBody] = useState('');
	const [editing, setEditing] = useState(false);
	const [editTitle, setEditTitle] = useState('');
	const [editBody, setEditBody] = useState('');

	const { data, isLoading, isError } = useQuery({
		queryKey: ['question', id],
		queryFn: () => api.questions.get(id),
		enabled: !!user
	});

	const { data: skills } = useQuery({
		queryKey: ['skills'],
		queryFn: () => api.skills.list(),
		enabled: !!user
	});

	const invalidate = () => queryClient.invalidateQueries({ queryKey: ['question', id] });

	const postAnswer = useMutation({
		mutationFn: () => api.questions.answer(id, answerBody.trim()),
		onSuccess: () => {
			invalidate();
			setAnswerBody('');
			toast.success('Answer posted');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not post answer')
	});

	const saveQuestion = useMutation({
		mutationFn: () => api.questions.update(id, editTitle.trim(), editBody.trim()),
		onSuccess: () => {
			invalidate();
			setEditing(false);
			toast.success('Question updated');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not update')
	});

	const deleteQuestion = useMutation({
		mutationFn: () => api.questions.delete(id),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ['questions'] });
			toast.success('Question deleted');
			router.push('/questions');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not delete')
	});

	if (isLoading) {
		return (
			<div className="min-h-screen bg-background">
				<div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
					<Skeleton className="mb-6 h-4 w-24" />
					<Skeleton className="mb-3 h-10 w-3/4" />
					<Skeleton className="h-32 w-full rounded-xl" />
				</div>
			</div>
		);
	}

	if (isError || !data) {
		return (
			<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
				<p className="text-muted-foreground">This question could not be found.</p>
				<Link href="/questions">
					<Button variant="outline">Back to questions</Button>
				</Link>
			</div>
		);
	}

	const { question, answers } = data;
	const isOwner = question.asker_id === user?.user_id;
	const skillName = skills?.find((s) => s.skill_id === question.skill_id)?.name;

	const sortedAnswers = answers.slice().sort((a, b) => {
		const aAccepted = a.answer_id === question.accepted_answer_id ? 1 : 0;
		const bAccepted = b.answer_id === question.accepted_answer_id ? 1 : 0;
		if (aAccepted !== bAccepted) return bAccepted - aAccepted;
		return b.upvote_count - a.upvote_count;
	});

	return (
		<div className="min-h-screen bg-background">
			<div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
				<Link
					href="/questions"
					className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeft className="h-4 w-4" />
					Questions
				</Link>

				{/* Question */}
				<div className="animate-fade-in-up rounded-xl border border-border bg-card p-6">
					<div className="flex gap-4">
						<div className="shrink-0 pt-1">
							<VoteButton
								targetKind="question"
								targetId={question.question_id}
								count={question.upvote_count}
							/>
						</div>

						<div className="min-w-0 flex-1">
							{editing ? (
								<div className="space-y-3">
									<Input
										value={editTitle}
										onChange={(e) => setEditTitle(e.target.value)}
										maxLength={200}
									/>
									<textarea
										value={editBody}
										onChange={(e) => setEditBody(e.target.value)}
										rows={5}
										className="border-input flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
									/>
									<div className="flex justify-end gap-2">
										<Button
											size="sm"
											variant="ghost"
											onClick={() => setEditing(false)}
										>
											Cancel
										</Button>
										<Button
											size="sm"
											variant="brand"
											disabled={
												saveQuestion.isPending ||
												editTitle.trim().length < 8
											}
											onClick={() => saveQuestion.mutate()}
										>
											{saveQuestion.isPending && (
												<Loader2 className="h-3.5 w-3.5 animate-spin" />
											)}
											Save
										</Button>
									</div>
								</div>
							) : (
								<>
									<h1 className="font-serif text-2xl leading-tight text-foreground sm:text-3xl">
										{question.title}
									</h1>
									<p className="mt-3 whitespace-pre-wrap text-foreground/85">
										{question.body}
									</p>
									<div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
										{skillName && (
											<Badge variant="secondary" className="text-xs">
												{skillName}
											</Badge>
										)}
										<Link
											href={`/profile/${question.asker_id}`}
											className="flex items-center gap-1.5 hover:text-foreground"
										>
											<Avatar
												src={getPhotoUrl(question.asker_id)}
												alt="Asker"
												fallback="U"
												className="h-5 w-5"
											/>
											{isOwner ? 'You' : 'Member'}
										</Link>
										<span>· asked {timeAgo(question.created_at)}</span>

										{isOwner && (
											<div className="ml-auto flex items-center gap-1">
												<button
													onClick={() => {
														setEditTitle(question.title);
														setEditBody(question.body);
														setEditing(true);
													}}
													className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
													title="Edit"
												>
													<Pencil className="h-3.5 w-3.5" />
												</button>
												<button
													onClick={() => deleteQuestion.mutate()}
													disabled={deleteQuestion.isPending}
													className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
													title="Delete"
												>
													<Trash2 className="h-3.5 w-3.5" />
												</button>
											</div>
										)}
									</div>
								</>
							)}
						</div>
					</div>
				</div>

				{/* Answers */}
				<h2 className="mb-4 mt-8 font-serif text-xl text-foreground">
					{answers.length} {answers.length === 1 ? 'answer' : 'answers'}
				</h2>
				<div className="space-y-3">
					{sortedAnswers.map((a) => (
						<AnswerItem
							key={a.answer_id}
							answer={a}
							questionId={id}
							viewerId={user?.user_id}
							isAsker={isOwner}
							accepted={a.answer_id === question.accepted_answer_id}
						/>
					))}
				</div>

				{/* Post answer */}
				<div className="mt-8 rounded-xl border border-border bg-card p-5">
					<h3 className="mb-3 font-serif text-lg text-foreground">Your answer</h3>
					<textarea
						value={answerBody}
						onChange={(e) => setAnswerBody(e.target.value)}
						rows={5}
						placeholder="Share what you know…"
						className="border-input flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
					/>
					<div className="mt-3 flex justify-end">
						<Button
							variant="brand"
							disabled={postAnswer.isPending || answerBody.trim().length < 2}
							onClick={() => postAnswer.mutate()}
						>
							{postAnswer.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
							Post answer
						</Button>
					</div>
				</div>
			</div>
		</div>
	);
}
