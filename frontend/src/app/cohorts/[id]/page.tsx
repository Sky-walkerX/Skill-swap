'use client';

import { use } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, GraduationCap, Loader2, LogOut, Radio, UserMinus, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import api, { getPhotoUrl, type CohortStatus } from '@/lib/api';
import { CohortSessions } from '@/components/cohorts/CohortSessions';

function statusMeta(status: CohortStatus) {
	switch (status) {
		case 'open':
			return { label: 'Open', className: 'border-success/40 text-success' };
		case 'in_progress':
			return { label: 'In progress', className: 'border-primary/40 text-primary' };
		case 'completed':
			return { label: 'Completed', className: 'text-muted-foreground' };
		default:
			return { label: 'Cancelled', className: 'text-muted-foreground' };
	}
}

export default function CohortDetailPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = use(params);
	const queryClient = useQueryClient();
	const { user } = useAuth(true);

	const { data, isLoading, isError } = useQuery({
		queryKey: ['cohort', id],
		queryFn: () => api.cohorts.get(id),
		enabled: !!user
	});

	const { data: skills } = useQuery({
		queryKey: ['skills'],
		queryFn: () => api.skills.list(),
		enabled: !!user
	});

	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: ['cohort', id] });
		queryClient.invalidateQueries({ queryKey: ['cohorts'] });
	};

	const join = useMutation({
		mutationFn: () => api.cohorts.join(id),
		onSuccess: () => {
			invalidate();
			toast.success('Joined');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not join')
	});

	const leave = useMutation({
		mutationFn: () => api.cohorts.leave(id),
		onSuccess: () => {
			invalidate();
			toast.success('Left the group');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not leave')
	});

	const removeMember = useMutation({
		mutationFn: (userId: string) => api.cohorts.removeMember(id, userId),
		onSuccess: () => {
			invalidate();
			toast.success('Member removed');
		},
		onError: (err: Error) => toast.error(err.message || 'Could not remove member')
	});

	if (isLoading) {
		return (
			<div className="min-h-screen bg-background">
				<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
					<Skeleton className="mb-6 h-4 w-24" />
					<Skeleton className="mb-3 h-10 w-2/3" />
					<Skeleton className="mb-8 h-4 w-full max-w-lg" />
					<Skeleton className="h-40 w-full rounded-xl" />
				</div>
			</div>
		);
	}

	if (isError || !data) {
		return (
			<div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
				<p className="text-muted-foreground">This group could not be found.</p>
				<Link href="/cohorts">
					<Button variant="outline">Back to cohorts</Button>
				</Link>
			</div>
		);
	}

	const { cohort, members } = data;
	const isRoom = cohort.kind === 'room';
	const isHost = cohort.host_id === user?.user_id;
	const isMember = members.some((m) => m.user_id === user?.user_id);
	const meta = statusMeta(cohort.status);
	const Icon = isRoom ? Radio : GraduationCap;
	const full = members.length >= cohort.capacity;
	const canJoin = !isMember && cohort.status === 'open' && !full;
	const skillName = skills?.find((s) => s.skill_id === cohort.skill_id)?.name;

	return (
		<div className="min-h-screen bg-background">
			<div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
				<Link
					href="/cohorts"
					className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
				>
					<ArrowLeft className="h-4 w-4" />
					Cohorts &amp; Rooms
				</Link>

				{/* Header */}
				<div className="mb-8 animate-fade-in-up">
					<div className="mb-3 flex items-center gap-3">
						<span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
							<Icon className="h-3.5 w-3.5" />
							{isRoom ? 'Room' : 'Cohort'}
						</span>
						<Badge variant="outline" className={meta.className}>
							{meta.label}
						</Badge>
					</div>
					<h1 className="text-display-md text-foreground">{cohort.title}</h1>
					<div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
						{skillName && (
							<Badge variant="secondary" className="text-xs">
								{skillName}
							</Badge>
						)}
						<span className="inline-flex items-center gap-1">
							<Users className="h-3.5 w-3.5" />
							{members.length} / {cohort.capacity} members
						</span>
						{cohort.schedule_pattern && <span>{cohort.schedule_pattern}</span>}
					</div>
					{cohort.description && (
						<p className="mt-4 max-w-2xl whitespace-pre-wrap text-foreground/80">
							{cohort.description}
						</p>
					)}

					{/* Membership actions */}
					<div className="mt-6 flex flex-wrap items-center gap-3">
						{canJoin && (
							<Button
								variant="brand"
								disabled={join.isPending}
								onClick={() => join.mutate()}
							>
								{join.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
								Join {isRoom ? 'room' : 'cohort'}
							</Button>
						)}
						{isMember && !isHost && (
							<Button
								variant="outline"
								disabled={leave.isPending}
								onClick={() => leave.mutate()}
							>
								{leave.isPending ? (
									<Loader2 className="h-4 w-4 animate-spin" />
								) : (
									<LogOut className="h-4 w-4" />
								)}
								Leave
							</Button>
						)}
						{isHost && (
							<Badge variant="outline" className="border-primary/40 text-primary">
								You host this {isRoom ? 'room' : 'cohort'}
							</Badge>
						)}
						{!canJoin && !isMember && full && (
							<span className="text-sm text-muted-foreground">
								This group is full.
							</span>
						)}
					</div>
				</div>

				<div className="grid gap-8 lg:grid-cols-[1fr_280px]">
					{/* Sessions */}
					<div>
						<CohortSessions cohortId={id} cohortTitle={cohort.title} isHost={isHost} />
					</div>

					{/* Members */}
					<aside>
						<h2 className="mb-3 font-serif text-xl text-foreground">Members</h2>
						<Card className="gap-0 py-2">
							<ul className="divide-y divide-border">
								{members.map((m) => (
									<li
										key={m.user_id}
										className="flex items-center gap-3 px-4 py-3"
									>
										<Link href={`/profile/${m.user_id}`} className="shrink-0">
											<Avatar
												src={getPhotoUrl(m.user_id)}
												alt="Member"
												fallback="U"
												className="h-9 w-9 ring-1 ring-foreground/10"
											/>
										</Link>
										<div className="min-w-0 flex-1">
											<Link
												href={`/profile/${m.user_id}`}
												className="text-sm font-medium hover:underline"
											>
												{m.user_id === user?.user_id ? 'You' : 'Member'}
											</Link>
											{m.role === 'host' && (
												<p className="text-xs text-primary">Host</p>
											)}
										</div>
										{isHost &&
											m.role !== 'host' &&
											m.user_id !== user?.user_id && (
												<button
													onClick={() => removeMember.mutate(m.user_id)}
													disabled={removeMember.isPending}
													className="text-muted-foreground transition-colors hover:text-destructive"
													title="Remove member"
												>
													<UserMinus className="h-4 w-4" />
												</button>
											)}
									</li>
								))}
							</ul>
						</Card>
					</aside>
				</div>
			</div>
		</div>
	);
}
