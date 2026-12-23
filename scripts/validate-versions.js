#!/usr/bin/env node

"use strict";

const { readFileSync } = require("node:fs");

const manifestPaths = [
  "plugin.json",
  ".codex-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

// Semantic Versioning 2.0.0 (https://semver.org), without the leading "v".
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function readManifest(manifestPath) {
  return JSON.parse(readFileSync(manifestPath, "utf8"));
}

function formatVersion(version) {
  return version === undefined || version === null ? "<missing>" : JSON.stringify(version);
}

function sameVersion(actual, expected) {
  return actual === expected;
}

const rootManifest = readManifest("plugin.json");
const expectedVersion = rootManifest.version;
if (expectedVersion === undefined || expectedVersion === null || expectedVersion === "") {
  throw new Error("plugin.json is missing a version field");
}
if (typeof expectedVersion !== "string" || !SEMVER_RE.test(expectedVersion)) {
  throw new Error(
    `plugin.json version must be a semantic version (x.y.z); got ${formatVersion(expectedVersion)}`,
  );
}

for (const manifestPath of manifestPaths) {
  const manifest = readManifest(manifestPath);

  if (manifestPath.endsWith("marketplace.json")) {
    if (!Array.isArray(manifest.plugins) || manifest.plugins.length === 0) {
      throw new Error(`${manifestPath} has no plugins array to validate against ${expectedVersion}`);
    }

    // Marketplaces can list more than one plugin. Checking only plugins[0]
    // lets a stale or missing version hide in every later entry.
    manifest.plugins.forEach((plugin, index) => {
      const version = plugin?.version;
      if (!sameVersion(version, expectedVersion)) {
        const name = typeof plugin?.name === "string" && plugin.name.trim()
          ? ` (${plugin.name})`
          : "";
        throw new Error(
          `${manifestPath} plugins[${index}]${name} has version ${formatVersion(version)}; expected ${expectedVersion}`,
        );
      }
    });
  } else if (!sameVersion(manifest.version, expectedVersion)) {
    throw new Error(
      `${manifestPath} has version ${formatVersion(manifest.version)}; expected ${expectedVersion}`,
    );
  }
}

console.log(`All plugin manifests use version ${expectedVersion}.`);
