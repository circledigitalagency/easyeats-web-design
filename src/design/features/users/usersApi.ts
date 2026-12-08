import type { MemberInput, TeamMember } from './types';

/**
 * The server decides who the caller may manage (only their own franchises) and refuses anyone but an owner.
 * Creating a person generates a temporary password on the server and emails an activation link. The portal never
 * sees or shows the password. The person must reset it on first sign-in.
 */
export interface UsersApi {
  list(): Promise<TeamMember[]>;
  create(input: MemberInput): Promise<TeamMember>;
  /** Email cannot change here, it is the person's login. */
  update(id: string, input: Omit<MemberInput, 'email'>): Promise<TeamMember>;
  /** Refused with `last_owner` when it would leave no active owner. */
  setActive(id: string, active: boolean): Promise<TeamMember>;
  /** Removes an inactive person for good. Their past activity stays in the audit trail. Refused unless they are inactive. */
  remove(id: string): Promise<void>;
  /** Sends a fresh link and restarts the clock. Returns the people who were sent one. */
  resendActivation(ids: string[]): Promise<TeamMember[]>;
}
