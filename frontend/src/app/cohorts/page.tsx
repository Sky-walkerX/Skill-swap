'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { GraduationCap, Plus, Radio, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/useAuth';
import api, { type CohortKind } from '@/lib/api';
import { CohortCard } from '@/components/cohorts/CohortCard';
import { CreateCohortDialog } from '@/components/cohorts/CreateCohortDialog';

export default function CohortsPage() {
	const { user } = useAuth(true);
	const [kind, setKind] = useState<CohortKind>('cohort');
	const [openSeatsOnly, setOpenSeatsOnly] = useState(false);
	const [dialogOpen, setDialogOpen] = useState(false);

	const { data, isLoading } = useQuery({
		queryKey: ['cohorts', kind, openSeatsOnly],
		queryFn: () => api.cohorts.list({ kind, has_seats: openSeatsOnly || undefined, limit: 60 }),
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

	const cohorts = data?.cohorts ?? [];
	const isRoom = kind === 'room';

	return (
		<div className="min-h-screen bg-background">
			<div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
				{/* Header */}
				<div className="mb-8 flex flex-col gap-4 animate-fade-in-up md:flex-row md:items-end md:justify-between">
					<div>
						<p className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
							<Sparkles className="h-3.5 w-3.5 text-accent" />
							Learn together
						</p>
						<h1 className="text-display-md text-foreground">Cohorts &amp; Rooms</h1>
						<p className="mt-2 text-lg text-muted-foreground">
							Join a group learning the same skill, or drop into a live practice room.
						</p>
					</div>
					<Button
						variant="brand"
						onClick={() => setDialogOpen(true)}
						className="self-start md:self-auto"
					>
						<Plus className="h-4 w-4" />
						{isRoom ? 'Open a room' : 'Start a cohort'}
					</Button>
				</div>

				{/* Controls */}
				<div className="mb-8 flex flex-wrap items-center justify-between gap-3">
					<Tabs value={kind} onValueChange={(v) => setKind(v as CohortKind)}>
						<TabsList>
							<TabsTrigger value="cohort" className="gap-1.5">
								<GraduationCap className="h-3.5 w-3.5" />
								Cohorts
							</TabsTrigger>
							<TabsTrigger value="room" className="gap-1.5">
								<Radio className="h-3.5 w-3.5" />
								Rooms
							</TabsTrigger>
						</TabsList>
					</Tabs>
					<label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
						<input
							type="checkbox"
							checked={openSeatsOnly}
							onChange={(e) => setOpenSeatsOnly(e.target.checked)}
							className="h-4 w-4 rounded border-input accent-primary"
						/>
						Open seats only
					</label>
				</div>

				{/* Grid */}
				{isLoading ? (
					<div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5">
						{[1, 2, 3, 4, 5, 6].map((i) => (
							<Card key={i} className="py-0">
								<div className="space-y-3 p-5">
									<Skeleton className="h-4 w-20" />
									<Skeleton className="h-6 w-3/4" />
									<Skeleton className="h-4 w-full" />
									<Skeleton className="h-4 w-1/3" />
								</div>
							</Card>
						))}
					</div>
				) : cohorts.length > 0 ? (
					<div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-5 stagger-children">
						{cohorts.map((c) => (
							<CohortCard
								key={c.cohort_id}
								cohort={c}
								skillName={skillName.get(c.skill_id)}
							/>
						))}
					</div>
				) : (
					<Card>
						<CardContent className="flex flex-col items-center py-16 text-center">
							<div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
								{isRoom ? (
									<Radio className="h-8 w-8 text-muted-foreground" />
								) : (
									<GraduationCap className="h-8 w-8 text-muted-foreground" />
								)}
							</div>
							<h3 className="mb-1 text-lg font-semibold text-foreground">
								{isRoom ? 'No rooms open yet' : 'No cohorts yet'}
							</h3>
							<p className="mb-6 max-w-sm text-muted-foreground">
								{isRoom
									? 'Open the first drop-in room and invite others to practise live.'
									: 'Be the first to gather a group around a skill you love.'}
							</p>
							<Button variant="outline" onClick={() => setDialogOpen(true)}>
								<Plus className="h-4 w-4" />
								{isRoom ? 'Open a room' : 'Start a cohort'}
							</Button>
						</CardContent>
					</Card>
				)}
			</div>

			<CreateCohortDialog
				open={dialogOpen}
				onClose={() => setDialogOpen(false)}
				defaultKind={kind}
			/>
		</div>
	);
}
