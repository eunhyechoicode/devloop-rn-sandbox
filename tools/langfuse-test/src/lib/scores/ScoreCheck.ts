/** One keeps_constraints score as read back from Langfuse. */
export type FoundScore = { id: string; observationId: string; configId?: string | null };

/** What one generation must have after --run: one score with this ID, linked to this config. */
export type ExpectedScore = { observationId: string; scoreId: string; configId: string };
