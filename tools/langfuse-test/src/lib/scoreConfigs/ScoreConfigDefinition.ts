/** The data types this sync can create. Values are the Langfuse API's names. */
export enum ConfigDataType {
  Boolean = "BOOLEAN",
  Numeric = "NUMERIC",
}

/** One config from score-configs/score-configs.yaml. Minimum and maximum only on NUMERIC. */
export type ScoreConfigDefinition = {
  name: string;
  dataType: ConfigDataType;
  minValue?: number;
  maxValue?: number;
  description?: string;
};
