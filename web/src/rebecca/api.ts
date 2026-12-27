import { API_BASE, ApiError } from "../api";
import { apiErrorDetails } from "../api/errors";

export type RsvpPayload = {
  guardian_name: string;
  child_name: string;
  attending: boolean;
  companions_count: number;
  message?: string;
};

export type RsvpRow = {
  id: string;
  guardian_name: string;
  child_name: string;
  attending: boolean;
  companions_count: number;
  message: string | null;
  created_at: string;
  updated_at: string;
};

export type RsvpSubmitResult = {
  ok: boolean;
  updated: boolean;
  rsvp: RsvpRow;
};

export type RsvpListResult = {
  items: RsvpRow[];
  total: number;
  attending_count: number;
  declined_count: number;
  guests_expected: number;
};

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

async function rebeccaRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(25_000),
  });
  const body = await parseBody(res);
  if (!res.ok) {
    const details = apiErrorDetails(body, `Pedido falhou (${res.status})`);
    throw new ApiError(details.message, res.status, details);
  }
  return body as T;
}

export function submitRsvp(payload: RsvpPayload): Promise<RsvpSubmitResult> {
  return rebeccaRequest<RsvpSubmitResult>("/public/rebecca/rsvp", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listRsvps(accessToken: string): Promise<RsvpListResult> {
  return rebeccaRequest<RsvpListResult>("/public/rebecca/rsvps", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
}

export { ApiError };
