// @ts-check
import { join } from "node:path/posix";
import {
	getFileHashSync,
	excludeFilter,
	includeOnlyFilter,
	hasInterestingExtension,
	moduleIsInterestingForDiff,
} from "./helpers.mjs";
import { bus } from "#utl/bus.mjs";
import findAllFiles from "#utl/find-all-files.mjs";

/**
 * @import { IModule } from "../../types/dependency-cruiser.mjs"
 * @import { ICruiseResult } from "../../types/cruise-result.mjs"
 * @import { IStrictExcludeType, IStrictIncludeOnlyType } from "../../types/strict-filter-types.mjs"
 */

/**
 * @typedef {Object} ICachePartition
 * @property {IModule[]} reusable cached modules that are safe to reuse as-is
 * @property {string[]} dirty cached source paths that need re-extraction
 * @property {string[]} added file paths present on disk but absent from the cache
 */

/**
 * Partitions a cached cruise result against the current file system state into
 * reusable, dirty and added buckets, so callers can re-extract only the delta
 * instead of discarding the whole cache.
 *
 * A cached module is reusable iff:
 *   1. its content checksum still matches the file on disk, AND
 *   2. every dependency it resolved to a project file still exists in the
 *      current file set (i.e. no transitive resolution can have changed).
 *
 * Deleted/renamed files invalidate their cached importers via rule 2.
 *
 * @param {string} pDirectory
 * @param {ICruiseResult} pCachedCruiseResult
 * @param {Object} pOptions
 * @param {Set<string>} pOptions.extensions
 * @param {string} pOptions.baseDir
 * @param {IStrictExcludeType} pOptions.exclude
 * @param {IStrictIncludeOnlyType=} pOptions.includeOnly
 * @returns {ICachePartition}
 */
export default function partitionCache(
	pDirectory,
	pCachedCruiseResult,
	pOptions,
) {
	bus.debug("cache: partition: scan files");
	const lFileSet = new Set(
		findAllFiles(pDirectory, {
			baseDir: pOptions.baseDir,
			excludeFilterFn: excludeFilter(pOptions.exclude),
			includeOnlyFilterFn: includeOnlyFilter(pOptions.includeOnly),
		}).filter(hasInterestingExtension(pOptions.extensions)),
	);

	const lCachedSources = new Set(
		pCachedCruiseResult.modules.map((pModule) => pModule.source),
	);
	// Only project files (the ones findAllFiles can reach) participate in the
	// "deleted" set. node_modules / unfollowable / doNotFollow modules live in
	// the cache but aren't enumerated by findAllFiles, so absence there must
	// not be read as deletion.
	const lTrackedCachedSources = new Set(
		pCachedCruiseResult.modules
			.filter(moduleIsInterestingForDiff)
			.map((pModule) => pModule.source),
	);
	const lDeletedSources = new Set();
	for (const lSource of lTrackedCachedSources) {
		if (!lFileSet.has(lSource)) {
			lDeletedSources.add(lSource);
		}
	}

	bus.debug("cache: partition: classify cached modules");
	const lReusable = [];
	const lDirty = [];

	for (const lModule of pCachedCruiseResult.modules) {
		if (!moduleIsInterestingForDiff(lModule)) {
			lReusable.push(lModule);
			continue;
		}
		if (lDeletedSources.has(lModule.source)) {
			continue;
		}
		const lCurrentHash = getFileHashSync(
			join(pOptions.baseDir, lModule.source),
		);
		if (lCurrentHash !== lModule.checksum) {
			lDirty.push(lModule.source);
			continue;
		}
		const lHasStaleProjectDep = (lModule.dependencies ?? []).some(
			(pDep) => !pDep.couldNotResolve && lDeletedSources.has(pDep.resolved),
		);
		if (lHasStaleProjectDep) {
			lDirty.push(lModule.source);
			continue;
		}
		lReusable.push(lModule);
	}

	const lAdded = [];
	for (const lFile of lFileSet) {
		if (!lCachedSources.has(lFile)) {
			lAdded.push(lFile);
		}
	}

	bus.debug("cache: partition: done");
	return { reusable: lReusable, dirty: lDirty, added: lAdded };
}
