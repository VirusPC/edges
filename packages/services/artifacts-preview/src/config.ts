import { DEFAULT_MAX_BODY_BYTES } from "./http.js";

export const MAX_BODY_BYTES_ERROR =
  "EDGES_ARTIFACTS_MAX_BODY_BYTES must be a positive integer (bytes)";

export function parseMaxBodyBytes(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_MAX_BODY_BYTES;
  }
  const maxBodyBytes = Number(value);
  if (!Number.isSafeInteger(maxBodyBytes) || maxBodyBytes < 1) {
    throw new Error(MAX_BODY_BYTES_ERROR);
  }
  return maxBodyBytes;
}
