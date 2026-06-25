'use client';

import Link from 'next/link';
import { GraduationCap, Radio, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { Cohort, CohortStatus } from '@/lib/api';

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

interface CohortCardProps {
	cohort: Cohort;
	skillName?: string;
}

export function CohortCard({ cohort, skillName }: CohortCardProps) {
	const isRoom = cohort.kind === 'room';
	const meta = statusMeta(cohort.status);
	const Icon = isRoom ? Radio : GraduationCap;

	return (
		<Link href={`/cohorts/${cohort.cohort_id}`} className="group block">
			<Card className="h-full gap-0 py-0 transition-colors hover:border-foreground/25">
				<div className="flex flex-col gap-3 p-5">
					<div className="flex items-center justify-between gap-2">
						<span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
							<Icon className="h-3.5 w-3.5" />
							{isRoom ? 'Room' : 'Cohort'}
						</span>
						<Badge variant="outline" className={meta.className}>
							{meta.label}
						</Badge>
					</div>

					<div>
						<h3 className="font-serif text-xl leading-snug text-foreground transition-colors group-hover:text-primary">
							{cohort.title}
						</h3>
						{skillName && (
							<p className="mt-1 text-xs text-muted-foreground">{skillName}</p>
						)}
					</div>

					{cohort.description && (
						<p className="line-clamp-2 text-sm text-muted-foreground">
							{cohort.description}
						</p>
					)}

					<div className="mt-auto flex items-center gap-4 pt-1 text-xs text-muted-foreground">
						<span className="inline-flex items-center gap-1">
							<Users className="h-3.5 w-3.5" />
							Up to {cohort.capacity}
						</span>
						{cohort.schedule_pattern && (
							<span className="truncate">{cohort.schedule_pattern}</span>
						)}
					</div>
				</div>
			</Card>
		</Link>
	);
}
