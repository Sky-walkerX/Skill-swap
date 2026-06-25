'use client';

import { useCallback, useEffect, useState } from 'react';
import { LiveKitRoom, VideoConference, RoomAudioRenderer } from '@livekit/components-react';
import '@livekit/components-styles';
import { Loader2, PhoneOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import api from '@/lib/api';

interface CohortCallProps {
	cohortSessionId: string;
	title: string;
	onClose: () => void;
}

/**
 * Full-screen LiveKit room for a cohort/room session. Mirrors the chat
 * `VideoCall` component but pulls its token from `cohorts.joinToken`, which the
 * server only issues inside the session's join window.
 */
export function CohortCall({ cohortSessionId, title, onClose }: CohortCallProps) {
	const [token, setToken] = useState<string | null>(null);
	const [url, setUrl] = useState('');
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const data = await api.cohorts.joinToken(cohortSessionId);
				if (cancelled) return;
				setToken(data.token);
				setUrl(data.url);
			} catch (err) {
				if (cancelled) return;
				setError(
					err instanceof Error
						? err.message
						: 'Could not join — the room may not be live yet.'
				);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [cohortSessionId]);

	const handleDisconnect = useCallback(() => {
		setToken(null);
		setUrl('');
		onClose();
	}, [onClose]);

	if (error) {
		return (
			<div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-black/90 p-8 text-center">
				<p className="max-w-sm text-sm text-white/80">{error}</p>
				<Button variant="outline" onClick={onClose} className="border-white/30 text-white">
					Close
				</Button>
			</div>
		);
	}

	if (!token) {
		return (
			<div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-black/90">
				<Loader2 className="h-8 w-8 animate-spin text-white/70" />
				<p className="text-sm text-white/70">Connecting…</p>
			</div>
		);
	}

	return (
		<div className="fixed inset-0 z-[70] flex flex-col bg-black">
			<div className="flex items-center justify-between bg-zinc-900 px-4 py-2">
				<span className="truncate text-sm font-medium text-white">{title}</span>
				<Button
					variant="ghost"
					size="icon"
					className="text-white hover:bg-zinc-800"
					onClick={handleDisconnect}
				>
					<X className="h-5 w-5" />
				</Button>
			</div>
			<div className="flex-1">
				<LiveKitRoom
					serverUrl={url}
					token={token}
					connect={true}
					onDisconnected={handleDisconnect}
					data-lk-theme="default"
					style={{ height: '100%' }}
				>
					<VideoConference />
					<RoomAudioRenderer />
				</LiveKitRoom>
			</div>
			<div className="flex justify-center bg-zinc-900 py-3">
				<Button
					variant="destructive"
					size="lg"
					className="rounded-full"
					onClick={handleDisconnect}
				>
					<PhoneOff className="mr-2 h-5 w-5" />
					Leave
				</Button>
			</div>
		</div>
	);
}
