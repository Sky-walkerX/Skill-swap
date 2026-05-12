import { describe, it, expect } from 'vitest';
import { availableActions, canProposeSession } from './sessionActions';

const PROPOSER = 'user-proposer';
const OTHER = 'user-other';

describe('availableActions', () => {
	it('lets the other party accept or cancel a proposed session', () => {
		expect(availableActions({ proposer_id: PROPOSER, status: 'proposed' }, OTHER)).toEqual([
			'accept',
			'cancel'
		]);
	});

	it('lets the proposer only cancel their own proposed session (cannot accept it)', () => {
		expect(availableActions({ proposer_id: PROPOSER, status: 'proposed' }, PROPOSER)).toEqual([
			'cancel'
		]);
	});

	it('lets either party complete or cancel an accepted session', () => {
		expect(availableActions({ proposer_id: PROPOSER, status: 'accepted' }, PROPOSER)).toEqual([
			'complete',
			'cancel'
		]);
		expect(availableActions({ proposer_id: PROPOSER, status: 'accepted' }, OTHER)).toEqual([
			'complete',
			'cancel'
		]);
	});

	it('offers no actions on terminal (cancelled/completed) sessions', () => {
		expect(availableActions({ proposer_id: PROPOSER, status: 'cancelled' }, OTHER)).toEqual([]);
		expect(availableActions({ proposer_id: PROPOSER, status: 'completed' }, PROPOSER)).toEqual(
			[]
		);
	});
});

describe('canProposeSession', () => {
	it('allows proposing only when the swap is accepted', () => {
		expect(canProposeSession('accepted')).toBe(true);
	});

	it('blocks proposing for non-accepted swaps', () => {
		expect(canProposeSession('completed')).toBe(false);
		expect(canProposeSession('pending')).toBe(false);
		expect(canProposeSession('rejected')).toBe(false);
	});
});
