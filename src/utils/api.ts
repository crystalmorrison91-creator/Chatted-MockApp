export async function parseApiJson<T = any>(resp: Response): Promise<T> {
  const raw = await resp.text();
  if (!raw) {
    return {} as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return {
      error: resp.ok
        ? 'Unexpected response format from server.'
        : `Server error (${resp.status}). Please try again.`
    } as T;
  }
}
