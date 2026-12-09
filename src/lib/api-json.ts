import { api } from "./api-client";

/** An error the server sent back on purpose (not found, not allowed, bad input). Retrying won't change it. */
export class AnsweredError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Calls the API and returns `data`, throwing the server's own message when it says no. */
export async function apiJson<T = any>(path: string, options?: RequestInit): Promise<T> {
  const res = await api(path, options);
  const json = await res.json().catch(() => null) as any;
  if (!json?.success) {
    throw new AnsweredError(json?.error || json?.message || `Request failed (${res.status})`, res.status);
  }
  return json.data as T;
}

/** React Query `retry`: retry network failures a little, never an answer the server gave on purpose. */
export const retryNetworkOnly = (count: number, err: unknown) => !(err instanceof AnsweredError) && count < 2;
