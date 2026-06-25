import type { SessionResponse } from '@/lib/api';

/** The mutating actions a viewer can take on a session, mapped to `api.sessions.*`. */
export type SessionAction = 'accept' | 'cancel' | 'complete';

/**
 * Which actions the current viewer may take on a session, derived purely from
 * the session's status and whether the viewer proposed it. Mirrors the backend
 * rules in `session_service.go`:
 *   - proposed:  proposer may only cancel (withdraw); the other party may
 *                accept or cancel (decline).
 *   - accepted:  either party may complete or cancel.
 *   - terminal:  no actions.
 *
 * The component decides labels (e.g. render 'cancel' as "Decline" for a
 * proposed session the viewer didn't propose).
 */
export function availableActions(
	session: Pick<SessionResponse, 'proposer_id' | 'status'>,
	viewerId: string
): SessionAction[] {
	switch (session.status) {
		case 'proposed':
			return session.proposer_id === viewerId ? ['cancel'] : ['accept', 'cancel'];
		case 'accepted':
			return ['complete', 'cancel'];
		default:
			return [];
	}
}

/**
 * A new session can only be proposed while the swap is accepted — the backend
 * rejects proposals on any other swap status.
 */
export function canProposeSession(swapStatus: string): boolean {
	return swapStatus === 'accepted';
}
