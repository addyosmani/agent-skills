"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const VALIDATOR = path.join(__dirname, "validate-plugin-manifest.js");
const SCHEMA_ID = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";

function run(cwd) {
  return spawnSync(process.execPath, [VALIDATOR], { cwd, encoding: "utf8" });
}

function runWith(t, content) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "validate-plugin-manifest-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  if (content !== undefined) fs.writeFileSync(path.join(root, "plugin.json"), content);
  return run(root);
}

const manifest = (fields) => JSON.stringify({ $schema: SCHEMA_ID, name: "agent-skills", ...fields });

test("the CLI accepts the repository manifest", () => {
  const result = run(path.join(__dirname, ".."));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /plugin\.json matches the Agent Plugins 1\.0\.0 schema/);
});

const accepted = {
  "only the required fields": {},
  "every field the schema defines": {
    version: "1.2.3",
    description: "Skills",
    author: { name: "A", email: "a@example.com", url: "https://example.com" },
    homepage: "https://example.com",
    repository: "https://example.com/repo",
    license: "MIT",
    keywords: ["skills"],
    extensions: { "com.example.client": { anything: [1, null] } },
  },
  "empty containers": { author: {}, keywords: [], extensions: {} },
  "a 64-character name": { name: "a".repeat(64) },
  "a name with dots and hyphens": { name: "a.b-c.1" },
};

for (const [label, fields] of Object.entries(accepted)) {
  test(`the CLI accepts ${label}`, (t) => {
    const result = runWith(t, manifest(fields));
    assert.equal(result.status, 0, result.stdout + result.stderr);
  });
}

const rejected = [
  ["author as a string", { author: "Addy Osmani" }, "author must be an object, got a string"],
  ["author as null", { author: null }, "author must be an object, got null"],
  ["author as an array", { author: [] }, "author must be an object, got an array"],
  ["a non-string author field", { author: { name: 1 } }, "author.name must be a string, got a number"],
  ["an unknown author field", { author: { twitter: "x" } }, "author.twitter is not a field the schema allows"],
  ["a missing $schema", { $schema: undefined }, "$schema is required"],
  ["a different $schema", { $schema: "https://example.com" }, `$schema must be "${SCHEMA_ID}"`],
  ["a missing name", { name: undefined }, "name is required"],
  ["a non-string name", { name: 1 }, "name must be a string, got a number"],
  ["an empty name", { name: "" }, "name must be 1 to 64"],
  ["a 65-character name", { name: "a".repeat(65) }, "name must be 1 to 64"],
  ["an uppercase name", { name: "Agent" }, "name must be 1 to 64"],
  ["a name with a double hyphen", { name: "a--b" }, "name must be 1 to 64"],
  ["a name with a trailing newline", { name: "agent\n" }, "name must be 1 to 64"],
  ["keywords as a string", { keywords: "skills" }, "keywords must be an array, got a string"],
  ["a non-string keyword", { keywords: ["a", 2] }, "keywords[1] must be a string, got a number"],
  ["extensions as an array", { extensions: [] }, "extensions must be an object, got an array"],
  ["a non-object extension", { extensions: { "com.x": "y" } }, "extensions.com.x must be an object, got a string"],
  ["an unknown field", { skills: "./skills" }, "skills is not a field the schema allows"],
  ["an unknown field named like an Object method", { toString: "x" }, "toString is not a field the schema allows"],
];
for (const field of ["version", "description", "homepage", "repository", "license"]) {
  rejected.push([`a non-string ${field}`, { [field]: {} }, `${field} must be a string, got an object`]);
}

for (const [label, fields, message] of rejected) {
  test(`the CLI rejects ${label}`, (t) => {
    const result = runWith(t, manifest(fields));
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(result.stderr.includes(message), result.stderr);
  });
}

test("the CLI reports every problem in one run", (t) => {
  const result = runWith(t, manifest({ author: "x", keywords: "y" }));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /author must be an object/);
  assert.match(result.stderr, /keywords must be an array/);
});

for (const [label, content, message] of [
  ["a missing file", undefined, /plugin\.json could not be read: ENOENT/],
  ["malformed JSON", '{"name":', /plugin\.json could not be read: /],
  ["a manifest that is not an object", "[]", /the manifest must be an object, got an array/],
]) {
  test(`the CLI rejects ${label}`, (t) => {
    const result = runWith(t, content);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, message);
  });
}
