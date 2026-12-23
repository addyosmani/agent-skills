#!/usr/bin/env node
/**
 * validate-plugin-manifest.js
 *
 * Checks the shape of the root plugin.json against the Agent Plugins 1.0.0
 * schema: https://agent-plugins.org/schemas/1.0.0/plugin.schema.json
 *
 * The spec makes a wrong type in a field like `author` fatal (§5.2), and a
 * client can fail silently: with `author` as a string instead of an object,
 * Copilot CLI installs the plugin and loads none of its skills. `claude plugin
 * validate` accepts that file, so it does not cover this.
 *
 * Unknown fields and a non-object `extensions` are only reported and ignored by
 * clients, but they are still schema violations, so this check rejects them too.
 *
 * The rules are written out here so the check needs no dependency and no
 * network. If the manifest moves to a newer schema, update both together.
 * Version parity across manifests belongs to validate-versions.js.
 *
 * Exit codes: 0 = valid, 1 = one or more problems.
 */

"use strict";

const { readFileSync } = require("node:fs");

const MANIFEST = "plugin.json";
const SCHEMA_ID = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const NAME_RE = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
const REQUIRED = ["$schema", "name"];

const errors = [];

function describe(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "an array";
  return typeof value === "object" ? "an object" : `a ${typeof value}`;
}

function expectType(value, expected, field) {
  if (describe(value) === expected) return true;
  errors.push(`${field} must be ${expected}, got ${describe(value)}`);
  return false;
}

const string = (value, field) => expectType(value, "a string", field);

// An object limited to the given fields, each checked by its own rule.
const fields = (rules) => (value, field) => {
  if (!expectType(value, "an object", field || "the manifest")) return;
  for (const [key, child] of Object.entries(value)) {
    const childField = field ? `${field}.${key}` : key;
    if (Object.hasOwn(rules, key)) rules[key](child, childField);
    else errors.push(`${childField} is not a field the schema allows`);
  }
};

const checkManifest = fields({
  $schema(value, field) {
    if (value !== SCHEMA_ID) errors.push(`${field} must be "${SCHEMA_ID}"`);
  },
  name(value, field) {
    if (string(value, field) && (value.length > 64 || !NAME_RE.test(value))) {
      errors.push(
        `${field} must be 1 to 64 lowercase letters, digits, dots or hyphens, ` +
        `start and end with a letter or digit, and not contain ".." or "--"`,
      );
    }
  },
  version: string,
  description: string,
  author: fields({ name: string, email: string, url: string }),
  homepage: string,
  repository: string,
  license: string,
  keywords(value, field) {
    if (!expectType(value, "an array", field)) return;
    value.forEach((keyword, i) => string(keyword, `${field}[${i}]`));
  },
  extensions(value, field) {
    if (!expectType(value, "an object", field)) return;
    for (const [key, child] of Object.entries(value)) expectType(child, "an object", `${field}.${key}`);
  },
});

try {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  checkManifest(manifest, "");
  if (describe(manifest) === "an object") {
    for (const key of REQUIRED) {
      if (!Object.hasOwn(manifest, key)) errors.push(`${key} is required`);
    }
  }
} catch (error) {
  errors.push(`${MANIFEST} could not be read: ${error.message}`);
}

if (errors.length > 0) {
  console.error(`${MANIFEST} does not match the Agent Plugins 1.0.0 schema:`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exitCode = 1;
} else {
  console.log(`${MANIFEST} matches the Agent Plugins 1.0.0 schema.`);
}
