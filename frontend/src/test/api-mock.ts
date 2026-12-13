import { vi } from 'vitest';

/**
 * Use inside tests:  vi.mock('../api/client', async () => (await import('../test/api-mock')).clientModule());
 * Keeps the real ApiError / tokenStore but replaces every `api.*` call with a vi.fn().
 */
export async function clientModule() {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client');
  const api = Object.fromEntries(Object.keys(actual.api).map((name) => [name, vi.fn()]));
  return { ...actual, api };
}
