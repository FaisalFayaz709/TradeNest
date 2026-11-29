import { jsonData } from './api-client';

type ModerationKind = 'users' | 'sellers' | 'products';
type ModerationAction = 'suspend' | 'reactivate';

/** A reason is required at the API boundary as well; the caller may supply a reason from an explicit confirmation dialog, or use the legacy prompts. */
export async function moderateResource<T>(
  kind: ModerationKind, id: string, action: ModerationAction, confirmedReason?: string,
): Promise<T | null> {
  const reason = confirmedReason ?? window.prompt(`Reason for ${action} of this ${kind.slice(0, -1)} (10-500 characters):`);
  if (reason === null) return null;
  const clean = reason.trim();
  if (clean.length < 10 || clean.length > 500) {
    throw new Error('Moderation reasons must contain 10–500 characters.');
  }
  if (confirmedReason === undefined && !window.confirm(`Confirm ${action} of this ${kind.slice(0, -1)}? This action is audited.`)) return null;
  return jsonData<T>(`admin/${kind}/${encodeURIComponent(id)}/${action}`, 'POST', { reason: clean });
}
