import { ApiError } from "./registrations";

export type Office = {
  id: string;
  /** Location name shown in the second dropdown. */
  name: string;
  /** Full postal address, shown as-is. */
  address: string;
  /** Optional. Shown as a tel: link. */
  phone?: string;
  /** Optional. Shown as a mailto: link. */
  email?: string;
};

export type ContactState = {
  /** State name shown in the first dropdown. */
  name: string;
  offices: Office[];
};

function isContactState(value: unknown): value is ContactState {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as ContactState).name === "string" &&
    Array.isArray((value as ContactState).offices)
  );
}

/**
 * GET /api/v1/contacts. Resolves to the states with their locations.
 * Resolves to [] when the body is missing or malformed, so the caller can
 * fall back to its default data. Throws ApiError on network or HTTP failure.
 */
export async function fetchContactStates(
  signal?: AbortSignal,
): Promise<ContactState[]> {
  let res: Response;
  try {
    res = await fetch("/api/v1/contacts", { signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(
      "Cannot reach the server. Check your internet and try again.",
      0,
    );
  }

  if (!res.ok) {
    const problem = await res.json().catch(() => ({}));
    throw new ApiError(
      problem.detail ?? "Could not load contact details.",
      res.status,
    );
  }

  const body: unknown = await res.json().catch(() => null);
  return Array.isArray(body) ? body.filter(isContactState) : [];
}
