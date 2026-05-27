export default class ModuleGraphWithDependencySet {
  /** @type {Map<string, string[]>} */
  #reverseIndex;
  /**
   * Creates a module graph optimized for querying dependents.
   *
   * Builds a reverse adjacency index once in O(V+E) so getDependents is O(1)
   * per query. The previous implementation linear-scanned every module for
   * every lookup, making the overall dependents pass O(V*E) and a significant
   * bottleneck on large graphs (e.g. ~7s for 21k modules / 71k edges).
   *
   * @constructor
   * @param {import("../../types/dependency-cruiser.mjs").IModule[]} pModules
   */
  constructor(pModules) {
    this.#reverseIndex = new Map();
    for (const lModule of pModules) {
      for (const lDependency of lModule.dependencies) {
        let lDependents = this.#reverseIndex.get(lDependency.resolved);
        if (!lDependents) {
          lDependents = [];
          this.#reverseIndex.set(lDependency.resolved, lDependents);
        }
        lDependents.push(lModule.source);
      }
    }
  }

  /**
   * Returns true if the given module has dependents in the graph, false otherwise
   *
   * @param {import("../../types/dependency-cruiser.mjs").IModule} pModule
   * @returns {boolean}
   */
  moduleHasDependents(pModule) {
    return this.#reverseIndex.has(pModule.source);
  }

  /**
   * Returns an array of module source paths that depend on the given module
   *
   * @param {import("../../types/dependency-cruiser.mjs").IModule} pModule
   * @returns {Array<string>}
   */
  getDependents(pModule) {
    return this.#reverseIndex.get(pModule.source) ?? [];
  }
}
