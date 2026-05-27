import cacheStrategyType from "./cache-strategy-type.mjs";

export default {
  definitions: {
    CacheOptionsType: {
      type: "object",
      additionalProperties: false,
      properties: {
        folder: {
          type: "string",
          description:
            "The folder to store the cache in. Defaults to " +
            "node_modules/.cache/dependency-cruiser",
        },
        strategy: { $ref: "#/definitions/CacheStrategyType" },
        compress: {
          type: "boolean",
          description:
            "Whether to compress the cache or not\n" +
            "Setting this to true will adds a few ms to the execution time, but\n" +
            "typically reduces the cache size by 80-90%.\n" +
            "\n" +
            "Defaults to false.",
          default: false,
        },
        reuse: {
          type: "string",
          enum: ["all", "partial"],
          description:
            "How to reuse a stale cache when its revision data doesn't fully\n" +
            "match: 'all' (default) discards on any difference; 'partial' keeps\n" +
            "the cached modules whose content and transitive resolution didn't\n" +
            "change and only re-extracts the dirty ones. Requires the 'content'\n" +
            "strategy.",
          default: "all",
        },
      },
    },
    ...cacheStrategyType.definitions,
  },
};
