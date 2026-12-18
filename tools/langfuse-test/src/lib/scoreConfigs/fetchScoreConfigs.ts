import type { LangfuseClient } from "@langfuse/client";

const CONFIG_PAGE_SIZE = 100;

export type ScoreConfigsApi = { scoreConfigs: Pick<LangfuseClient["api"]["scoreConfigs"], "get" | "create"> };
/** A score config as Langfuse returns it (the client package does not export the type itself). */
export type ScoreConfig = Awaited<ReturnType<ScoreConfigsApi["scoreConfigs"]["get"]>>["data"][number];

/** Every score config of the project, archived ones included, page by page to the last page. */
export async function fetchScoreConfigs(api: ScoreConfigsApi): Promise<ScoreConfig[]> {
  const configs: ScoreConfig[] = [];
  for (let page = 1; ; page++) {
    const response = await api.scoreConfigs.get({ page, limit: CONFIG_PAGE_SIZE });
    for (const config of response.data) configs.push(config);
    if (page >= response.meta.totalPages) return configs;
  }
}
