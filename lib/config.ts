/**
 * Server-only configuration.
 *
 * Spec §5: validate required vars, never expose secrets client-side, never
 * hard-code phone numbers. Nothing here may be imported from a client
 * component — every value is a secret or an operational phone number.
 */

import "server-only";

function opt(key: string): string | undefined {
  const v = process.env[key]?.trim();
  return v ? v : undefined;
}

/** Recipients come from server config only — never from a request body. */
export const ARRIVAL_TEAM = [
  { role: "host", phone: opt("RCC_ARRIVAL_HOST_PHONE") },
  { role: "runner_01", phone: opt("RCC_ARRIVAL_RUNNER_01_PHONE") },
  { role: "runner_02", phone: opt("RCC_ARRIVAL_RUNNER_02_PHONE") },
].filter((r): r is { role: string; phone: string } => Boolean(r.phone));

export const EVENT_ID = opt("RCC_EVENT_ID") ?? "day-camp-2026-08-29";

export const bird = {
  apiKey: opt("BIRD_API_KEY"),
  workspaceId: opt("BIRD_WORKSPACE_ID"),
  channelId: opt("BIRD_CHANNEL_ID"),
  get configured() {
    return Boolean(this.apiKey && this.workspaceId && this.channelId);
  },
};

export const supabaseConfig = {
  url: opt("NEXT_PUBLIC_SUPABASE_URL"),
  serviceRoleKey: opt("SUPABASE_SERVICE_ROLE_KEY"),
  get configured() {
    return Boolean(this.url && this.serviceRoleKey);
  },
};

/**
 * Startup readiness, surfaced at /api/arrival (GET) so we can confirm the
 * deploy is correctly configured from a phone in the lobby rather than
 * discovering a missing env var when the first guest arrives.
 */
export function readiness() {
  return {
    supabase: supabaseConfig.configured,
    bird: bird.configured,
    teamRecipients: ARRIVAL_TEAM.length,
    eventId: EVENT_ID,
  };
}
