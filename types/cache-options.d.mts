export type cacheStrategyType = "metadata" | "content";

export interface ICacheOptions {
  /**
   * The folder to store the cache in.
   *
   * Defaults to node_modules/.cache/dependency-cruiser/
   */
  folder: string;
  /**
   * The strategy to use for caching.
   * - 'metadata': use git metadata to detect changes;
   * - 'content': use (a checksum of) the contents of files to detect changes.
   *
   * 'content'is useful if you're not on git or work on partial clones
   * (which is typical on CI's). Trade-of: the 'content' strategy is typically
   * slower.
   *
   * Defaults to 'metadata'
   */
  strategy: cacheStrategyType;
  /**
   * Whether to compress the cache or not
   *
   *  Setting this to true adds a few ms to the execution time, but
   * typically reduces the cache size by 80-90%.
   *
   * Defaults to false.
   */
  compress: boolean;
  /**
   * How to reuse a stale cache when its revision data doesn't fully match:
   * - 'all': all-or-nothing (default). Any difference discards the cache.
   * - 'partial': only invalidate the modules whose content (or transitive
   *   resolution) changed; reuse the rest. Requires the 'content' strategy.
   *
   * 'partial' is useful for monorepo CIs that restore a master cache to feature
   * branches, where routine commits perturb a handful of tracked files but
   * leave most of the graph intact.
   *
   * Defaults to 'all'.
   */
  reuse?: "all" | "partial";
}
