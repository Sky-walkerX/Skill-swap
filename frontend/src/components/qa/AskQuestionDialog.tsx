'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { SkillSelect } from '@/components/ui/skill-select';
import api from '@/lib/api';

interface AskQuestionDialogProps {
	open: boolean;
	onClose: () => void;
}

export function AskQuestionDialog({ open, onClose }: AskQuestionDialogProps) {
	const router = useRouter();
	const queryClient = useQueryClient();
	const [skillId, setSkillId] = useState('');
	const [title, setTitle] = useState('');
	const [body, setBody] = useState('');
	const [error, setError] = useState<string | null>(null);

	const reset = () => {
		setSkillId('');
		setTitle('');
		setBody('');
		setError(null);
	};

	const ask = useMutation({
		mutationFn: () =>
			api.questions.ask({
				skill_id: skillId || null,
				title: title.trim(),
				body: body.trim()
			}),
		onSuccess: (q) => {
			queryClient.invalidateQueries({ queryKey: ['questions'] });
			toast.success('Question posted');
			reset();
			onClose();
			router.push(`/questions/${q.question_id}`);
		},
		onError: (err: Error) => toast.error(err.message || 'Could not post question')
	});

	const submit = () => {
		setError(null);
		if (title.trim().length < 8) {
			setError('Write a clear title (at least 8 characters).');
			return;
		}
		if (body.trim().length < 15) {
			setError('Add a bit more detail so people can help.');
			return;
		}
		ask.mutate();
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Ask the community"
			description="Stuck on something? Describe it and let other members weigh in."
		>
			<div className="space-y-4">
				<div className="space-y-1.5">
					<Label htmlFor="q-skill">Related skill (optional)</Label>
					<SkillSelect id="q-skill" value={skillId} onChange={setSkillId} includeNone />
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="q-title">Title</Label>
					<Input
						id="q-title"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						placeholder="How do I keep watercolours from blooming?"
						maxLength={200}
					/>
				</div>

				<div className="space-y-1.5">
					<Label htmlFor="q-body">Details</Label>
					<textarea
						id="q-body"
						value={body}
						onChange={(e) => setBody(e.target.value)}
						placeholder="Share what you've tried and where you're stuck."
						rows={5}
						maxLength={5000}
						className="border-input flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
					/>
				</div>

				{error && <p className="text-sm text-destructive">{error}</p>}

				<div className="flex items-center justify-end gap-2 pt-1">
					<Button variant="ghost" onClick={onClose} disabled={ask.isPending}>
						Cancel
					</Button>
					<Button variant="brand" onClick={submit} disabled={ask.isPending}>
						{ask.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
						Post question
					</Button>
				</div>
			</div>
		</Modal>
	);
}
