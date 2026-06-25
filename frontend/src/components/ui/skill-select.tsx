'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

interface SkillSelectProps {
	value: string;
	onChange: (skillId: string) => void;
	includeNone?: boolean;
	noneLabel?: string;
	id?: string;
	className?: string;
	disabled?: boolean;
}

/**
 * Native <select> populated from the global skills catalogue. Used by the
 * cohort and Q&A creation forms. Styled to match the `ui/input` primitive.
 */
export function SkillSelect({
	value,
	onChange,
	includeNone = false,
	noneLabel = 'No specific skill',
	id,
	className,
	disabled
}: SkillSelectProps) {
	const { data: skills, isLoading } = useQuery({
		queryKey: ['skills'],
		queryFn: () => api.skills.list()
	});

	return (
		<select
			id={id}
			value={value}
			disabled={disabled || isLoading}
			onChange={(e) => onChange(e.target.value)}
			className={cn(
				'border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50',
				className
			)}
		>
			{includeNone && <option value="">{noneLabel}</option>}
			{!includeNone && value === '' && (
				<option value="" disabled>
					{isLoading ? 'Loading skills…' : 'Select a skill'}
				</option>
			)}
			{(skills ?? []).map((s) => (
				<option key={s.skill_id} value={s.skill_id}>
					{s.name}
				</option>
			))}
		</select>
	);
}
