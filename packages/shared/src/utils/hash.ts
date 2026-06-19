export function normalizeString(value: string): string {
  return value.toLowerCase().trim().replace(/\s+/g, " ");
}

export async function sha256(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function jobDedupKey(
  title: string,
  company: string,
  sourceUrl: string
): Promise<string> {
  return sha256(
    `${normalizeString(title)}|${normalizeString(company)}|${sourceUrl}`
  );
}

export async function searchCacheKey(params: Record<string, unknown>): Promise<string> {
  const normalized = JSON.stringify(params, Object.keys(params).sort());
  return sha256(normalized);
}
