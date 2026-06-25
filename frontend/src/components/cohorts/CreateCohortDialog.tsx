'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, GraduationCap, Radio } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { SkillSelect } from '@/components/ui/skill-select';
import api, { type CohortKind } from '@/lib/api';
import { cn } from '@/lib/utils';

interface CreateCohortDialogProps {
	open: boolean;
	onClose: () => void;
	defaultKind?: CohortKind;
}

export function CreateCohortDialog({
	open,
	onClose,
	defaultKind = 'cohort'
}: CreateCohortDialogProps) {
	const queryClient = useQueryClient();
	const [kind, setKind] = useState<CohortKind>(defaultKind);
	const [skillId, setSkillId] = useState('');
	const [title, setTitle] = useState('');
	const [description, setDescription] = useState('');
	const [capacity, setCapacity] = useState(8);
	const [schedule, setSchedule] = useState('');
	const [error, setError] = useState<string | null>(null);

	const reset = () => {
		setKind(defaultKind);
		setSkillId('');
		setTitle('');
		setDescription('');
		setCapacity(8);
		setSchedule('');
		setError(null);
	};

	const create = useMutation({
		mutationFn: () =>
			api.cohorts.create({
				skill_id: skillId,
				title: title.trim(),
				description: description.trim() || undefined,
				capacity,
				kind,
				is_public: true,
				schedule_pattern: schedule.trim() || undefined
			}),
		onSuccess: (cohort) => {
			queryClient.invalidateQueries({ queryKey: ['cohorts'] });
			toast.success(kind === 'room' ? 'Room created' : 'Cohort created');
			reset();
			onClose();
			return cohort;
		},
		onError: (err: Error) => toast.error(err.message || 'Could not create')
	});

	const submit = () => {
		setError(null);
		if (!skillId) {
			setError('Choose the skill this is about.');
			return;
		}
		if (title.trim().length < 3) {
			setError('Give it a title (at least 3 characters).');
			return;
		}
		create.mutate();
	};

	const isRoom = kind === 'room';

	return (
		<Modal
			open={open}
			onClose={onClose}
			title={isRoom ? 'Open a room' : 'Start a cohort'}
			description={
				isRoom
					? 'A public, drop-in practice room anyone can join while a session is live.'
					: 'A small group that learns a skill together over scheduled sessions.'
			}
		>
			<div className="space-y-4">
				{/* Kind toggle */}
				<div className="grid grid-cols-2 gap-2">
					{[
						{
							value: 'cohort' as const,
							label: 'Cohort',
							icon: GraduationCap,
							hint: 'Capped group'
						},
						{
							value: 'room' as const,
							label: 'Room',
							icon: Radio,
							hint: 'Public drop-in'
						}
					].map((opt) => {
						const Icon = opt.icon;
						const active = kind === opt.value;
						return (
							<button
								key={opt.value}
								type="button"
								onClick={() => setKind(opt.value)}
								className={cn(
									'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors',
									active
										? 'border-primary bg-primary/5'
										: 'border-border hover:border-foreground/30'
								)}
							>
								<span className="flex items-center gap-2 text-sm font-medium">
									<Icon
										className={cn(
											'h-4 w-4',
											active ? 'text-primary' : 'text-muted-foreground'
										)}
									/>
									{opt.label}
								</span>
								<span className="text-xs text-muted-foreground">{opt.hint}</span>
							</button>
						);
					})}
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="cohort-skill">Skill</Label>
					<SkillSelect id="cohort-skill" value={skillId} onChange={setSkillId} />
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="cohort-title">Title</Label>
					<Input
						id="cohort-title"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						placeholder={
							isRoom ? 'Friday React pairing' : 'Intro to watercolour — 4 weeks'
						}
						maxLength={120}
					/>
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="cohort-desc">Description</Label>
					<textarea
						id="cohort-desc"
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						placeholder="What will you cover? Who is it for?"
						rows={3}
						maxLength={1000}
						className="border-input flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
					/>
				</div>

				<div className="grid grid-cols-2 gap-3">
					<div className="space-y-1.5">
						<Label htmlFor="cohort-capacity">Capacity</Label>
						<Input
							id="cohort-capacity"
							type="number"
							min={2}
							max={100}
							value={capacity}
							onChange={(e) => setCapacity(Math.max(2, Number(e.target.value) || 2))}
						/>
					</div>
					<div className="space-y-1.5">
						<Label htmlFor="cohort-schedule">Schedule</Label>
						<Input
							id="cohort-schedule"
							value={schedule}
							onChange={(e) => setSchedule(e.target.value)}
							placeholder="Weekly · Tue 6pm"
							maxLength={80}
						/>
					</div>
				</div>

				{error && <p className="text-sm text-destructive">{error}</p>}

				<div className="flex items-center justify-end gap-2 pt-1">
					<Button variant="ghost" onClick={onClose} disabled={create.isPending}>
						Cancel
					</Button>
					<Button variant="brand" onClick={submit} disabled={create.isPending}>
						{create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
						{isRoom ? 'Open room' : 'Create cohort'}
					</Button>
				</div>
			</div>
		</Modal>
	);
}
