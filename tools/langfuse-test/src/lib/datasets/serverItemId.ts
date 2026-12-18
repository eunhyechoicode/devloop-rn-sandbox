/** The Langfuse item ID of a scene: item IDs are unique per project, so it starts with the dataset name. */
export function serverItemId(datasetName: string, shotId: string): string {
  return `${datasetName}.${shotId}`;
}
