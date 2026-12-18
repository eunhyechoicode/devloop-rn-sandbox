import type { ScoreConfig, ScoreConfigsApi } from "./fetchScoreConfigs.js";

/** A test stand-in for the score config API: serves `pages` in order and records every create. */
export function fakeScoreConfigsApi(pages: Partial<ScoreConfig>[][]) {
  const created: unknown[] = [];
  const requestedPages: number[] = [];
  const get = async ({ page = 1 } = {}) => {
    requestedPages.push(page);
    const data = pages[page - 1] ?? [];
    return { data, meta: { page, limit: data.length, totalItems: pages.flat().length, totalPages: pages.length } };
  };
  const create = async (request: unknown) => (created.push(request), request);
  return { api: { scoreConfigs: { get, create } } as unknown as ScoreConfigsApi, created, requestedPages };
}
