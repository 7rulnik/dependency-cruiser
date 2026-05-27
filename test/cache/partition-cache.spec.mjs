import { deepEqual } from "node:assert/strict";
import partitionCache from "#cache/partition-cache.mjs";

const EMPTY_SHA1 = "2jmj7l5rSw0yVb/vlWAYkK/YBwk=";

describe("[U] cache/partition-cache - reusable / dirty / added", () => {
  it("classifies an unmodified module as reusable", () => {
    deepEqual(
      partitionCache(
        ".",
        {
          modules: [
            {
              source: "in-folder-as-well-unmodified.js",
              checksum: EMPTY_SHA1,
              dependencies: [],
            },
          ],
        },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/unmodified",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [
          {
            source: "in-folder-as-well-unmodified.js",
            checksum: EMPTY_SHA1,
            dependencies: [],
          },
        ],
        dirty: [],
        added: [],
        changes: [],
      },
    );
  });

  it("classifies a checksum-mismatched module as dirty", () => {
    deepEqual(
      partitionCache(
        ".",
        {
          modules: [
            {
              source: "in-folder-as-well-different-checksum.js",
              checksum: "deliberately-wrong",
              dependencies: [],
            },
          ],
        },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/both-modified",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [],
        dirty: ["in-folder-as-well-different-checksum.js"],
        added: ["in-folder-as-well-no-checksum.js"],
        changes: [
          {
            name: "in-folder-as-well-different-checksum.js",
            type: "modified",
            checksum: EMPTY_SHA1,
          },
          {
            name: "in-folder-as-well-no-checksum.js",
            type: "added",
            checksum: EMPTY_SHA1,
          },
        ],
      },
    );
  });

  it("drops a deleted module and re-extracts its importers", () => {
    deepEqual(
      partitionCache(
        ".",
        {
          modules: [
            {
              source: "in-folder-as-well-unmodified.js",
              checksum: EMPTY_SHA1,
              dependencies: [
                { resolved: "gone.js", couldNotResolve: false },
              ],
            },
            {
              source: "gone.js",
              checksum: EMPTY_SHA1,
              dependencies: [],
            },
          ],
        },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/unmodified",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [],
        dirty: ["in-folder-as-well-unmodified.js"],
        added: [],
        changes: [
          {
            name: "in-folder-as-well-unmodified.js",
            type: "modified",
            checksum: EMPTY_SHA1,
          },
          { name: "gone.js", type: "deleted" },
        ],
      },
    );
  });

  it("reports new files as added", () => {
    deepEqual(
      partitionCache(
        ".",
        { modules: [] },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/unmodified",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [],
        dirty: [],
        added: ["in-folder-as-well-unmodified.js"],
        changes: [
          {
            name: "in-folder-as-well-unmodified.js",
            type: "added",
            checksum: EMPTY_SHA1,
          },
        ],
      },
    );
  });

  it("carries non-interesting cached modules along as reusable", () => {
    deepEqual(
      partitionCache(
        ".",
        {
          modules: [
            { source: "consolidated", consolidated: true },
            { source: "node:path", coreModule: true },
            { source: "could-not-resolve.js", couldNotResolve: true },
          ],
        },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/empty-folder",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [
          { source: "consolidated", consolidated: true },
          { source: "node:path", coreModule: true },
          { source: "could-not-resolve.js", couldNotResolve: true },
        ],
        dirty: [],
        added: [],
        changes: [],
      },
    );
  });

  it("does not invalidate an importer whose dep was couldNotResolve already", () => {
    deepEqual(
      partitionCache(
        ".",
        {
          modules: [
            {
              source: "in-folder-as-well-unmodified.js",
              checksum: EMPTY_SHA1,
              dependencies: [
                { resolved: "gone.js", couldNotResolve: true },
              ],
            },
          ],
        },
        {
          baseDir: "test/cache/__mocks__/find-content-changes/unmodified",
          exclude: {},
          includeOnly: {},
          extensions: new Set([".js"]),
        },
      ),
      {
        reusable: [
          {
            source: "in-folder-as-well-unmodified.js",
            checksum: EMPTY_SHA1,
            dependencies: [
              { resolved: "gone.js", couldNotResolve: true },
            ],
          },
        ],
        dirty: [],
        added: [],
        changes: [],
      },
    );
  });
});
