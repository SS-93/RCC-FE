import "server-only";
import { bird } from "../config";
import { maskPhone } from "../phone";

/**
 * Spec §6 — the single Bird integration point.
 *
 * Everything upstream talks to `sendSMS()` and knows nothing about Bird's
 * payload shape, so swapping to Twilio later is one file, not a refactor.
 *
 * NOTE FOR VERIFICATION: the request shape below is Bird's Channels API as of
 * writing. Confirm the endpoint and body against your workspace's API docs
 * before the event — if Bird has changed it, this function is the only thing
 * that needs editing. Run `npm run arrival:selftest` to check it live.
 */

export type SendResult =
  | { ok: true; providerMessageId?: string }
  | { ok: false; error: string; status?: number };

const ENDPOINT = (workspaceId: string, channelId: string) =>
  `https://api.bird.com/workspaces/${workspaceId}/channels/${channelId}/messages`;

export async function sendSMS({
  to,
  body,
}: {
  to: string;
  body: string;
}): Promise<SendResult> {
  // Not configured yet — log and succeed-as-noop so the whole arrival flow
  // stays testable before credentials land (spec §33: degrade gracefully).
  if (!bird.configured) {
    console.warn(
      `event=sms_stubbed reason=bird_not_configured to=${maskPhone(to)} chars=${body.length}`,
    );
    return { ok: true };
  }

  try {
    const response = await fetch(ENDPOINT(bird.workspaceId!, bird.channelId!), {
      method: "POST",
      headers: {
        Authorization: `AccessKey ${bird.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        receiver: {
          contacts: [{ identifierKey: "phonenumber", identifierValue: to }],
        },
        body: { type: "text", text: { text: body } },
      }),
      // A runner waiting on a hung request is worse than a failed send.
      signal: AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      // Read the body for diagnostics, but never echo it wholesale in prod.
      const detail = await response.text().catch(() => "");
      return {
        ok: false,
        status: response.status,
        error: detail.slice(0, 300) || `HTTP ${response.status}`,
      };
    }

    const data = (await response.json().catch(() => ({}))) as { id?: string };
    return { ok: true, providerMessageId: data.id };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "unknown send failure",
    };
  }
}
