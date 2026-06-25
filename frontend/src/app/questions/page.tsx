'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HelpCircle, MessagesSquare, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import api from '@/lib/api';
import { QuestionCard } from '@/components/qa/QuestionCard';
import { AskQuestionDialog } from '@/components/qa/AskQuestionDialog';

export default function QuestionsPage() {
	const { user } = useAuth(true);
	const [search, setSearch] = useState('');
	const [skillId, setSkillId] = useState('');
	const [dialogOpen, setDialogOpen] = useState(false);

	const { data: questions, isLoading } = useQuery({
		queryKey: ['questions', search, skillId],
		queryFn: () =>
			api.questions.list({
				q: search || undefined,
				skill_id: skillId || undefined,
				limit: 50
			}),
		enabled: !!user
	});

	const { data: skills } = useQuery({
		queryKey: ['skills'],
		queryFn: () => api.skills.list(),
		enabled: !!user
	});

	const skillName = useMemo(() => {
		const map = new Map<string, string>();
		(skills ?? []).forEach((s) => map.set(s.skill_id, s.name));
		return map;
	}, [skills]);

	const list = questions ?? [];

	return (
		<div className="min-h-screen bg-background">
			<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="mb-8 flex flex-col gap-4 animate-fade-in-up md:flex-row md:items-end md:justify-between">
					<div>
						<p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
							<MessagesSquare className="h-3.5 w-3.5 text-accent" />
							Community Q&amp;A
						</p>
						<h1 className="text-display-md text-foreground">Questions</h1>
						<p className="mt-2 text-lg text-muted-foreground">
							Ask the community, share what you know, and upvote the best answers.
						</p>
					</div>
					<Button
						variant="brand"
						onClick={() => setDialogOpen(true)}
						className="self-start md:self-auto"
					>
						<Plus className="h-4 w-4" />
						Ask a question
					</Button>
				</div>

				{/* Filters */}
				<div className="mb-8 grid gap-3 sm:grid-cols-[1fr_auto]">
					<div className="relative">
						<Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
						<Input
							placeholder="Search questions…"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							className="pl-10"
						/>
					</div>
					<select
						value={skillId}
						onChange={(e) => setSkillId(e.target.value)}
						className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] sm:w-52"
					>
						<option value="">All skills</option>
						{(skills ?? []).map((s) => (
							<option key={s.skill_id} value={s.skill_id}>
								{s.name}
							</option>
						))}
					</select>
				</div>

				{/* List */}
				{isLoading ? (
					<div className="space-y-3">
						{[1, 2, 3, 4].map((i) => (
							<Card key={i} className="py-0">
								<div className="flex gap-4 p-5">
									<Skeleton className="h-14 w-10" />
									<div className="flex-1 space-y-2">
										<Skeleton className="h-6 w-2/3" />
										<Skeleton className="h-4 w-full" />
										<Skeleton className="h-4 w-24" />
									</div>
								</div>
							</Card>
						))}
					</div>
				) : list.length > 0 ? (
					<div className="space-y-3 stagger-children">
						{list.map((q) => (
							<QuestionCard
								key={q.question_id}
								question={q}
								skillName={skillName.get(q.skill_id ?? '')}
							/>
						))}
					</div>
				) : (
					<Card>
						<CardContent className="flex flex-col items-center py-16 text-center">
							<div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
								<HelpCircle className="h-8 w-8 text-muted-foreground" />
							</div>
							<h3 className="mb-1 text-lg font-semibold text-foreground">
								{search || skillId ? 'No questions match' : 'No questions yet'}
							</h3>
							<p className="mb-6 max-w-sm text-muted-foreground">
								{search || skillId
									? 'Try a different search or skill filter.'
									: 'Be the first to ask the community something.'}
							</p>
							<Button variant="outline" onClick={() => setDialogOpen(true)}>
								<Plus className="h-4 w-4" />
								Ask a question
							</Button>
						</CardContent>
					</Card>
				)}
			</div>

			<AskQuestionDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
		</div>
	);
}
