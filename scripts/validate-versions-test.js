"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const VALIDATOR = path.join(__dirname, "validate-versions.js");
const VERSION = "1.2.3";
const manifestPaths = [
  "plugin.json",
  ".codex-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
  ".agents/plugins/marketplace.json",
];

function writeManifest(root, manifestPath, version) {
  const file = path.join(root, manifestPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const manifest = manifestPath.endsWith("marketplace.json")
    ? { plugins: [{ name: "agent-skills", version }] }
    : { name: "agent-skills", version };
  fs.writeFileSync(file, JSON.stringify(manifest));
}

function makeSandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "validate-versions-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const manifestPath of manifestPaths) writeManifest(root, manifestPath, VERSION);
  return root;
}

function run(root) {
  return spawnSync(process.execPath, [VALIDATOR], { cwd: root, encoding: "utf8" });
}

test("the CLI validates the repository manifests", () => {
  const result = run(path.join(__dirname, ".."));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /All plugin manifests use version .+\./);
});

test("the CLI accepts matching plugin and marketplace versions", (t) => {
  const result = run(makeSandbox(t));
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout.trim(), `All plugin manifests use version ${VERSION}.`);
  assert.equal(result.stderr, "");
});

for (const manifestPath of manifestPaths) {
  for (const problem of ["mismatched version", "missing version", "missing file", "malformed JSON"]) {
    test(`the CLI rejects ${problem} in ${manifestPath}`, (t) => {
      const root = makeSandbox(t);
      const file = path.join(root, manifestPath);
      if (problem === "mismatched version") writeManifest(root, manifestPath, "9.9.9");
      if (problem === "missing version") writeManifest(root, manifestPath, undefined);
      if (problem === "missing file") fs.rmSync(file);
      if (problem === "malformed JSON") fs.writeFileSync(file, '{"version":');
      const result = run(root);
      assert.equal(result.status, 1, result.stdout + result.stderr);
      assert.equal(result.stdout, "");
      if (problem === "malformed JSON") {
        assert.match(result.stderr, /SyntaxError/);
      } else if (problem === "missing file") {
        assert.match(result.stderr, /ENOENT/);
      } else if (manifestPath === "plugin.json" && problem === "missing version") {
        assert.match(result.stderr, /plugin\.json is missing a version field/);
      } else {
        assert.match(result.stderr, /has version .*; expected /);
        assert.ok(result.stderr.includes(manifestPath === "plugin.json" ? ".codex-plugin/plugin.json" : manifestPath));
      }
    });
  }
}

for (const version of ["", null, 123, {}, "not-a-version"]) {
  test(`the CLI rejects an invalid downstream version: ${JSON.stringify(version)}`, (t) => {
    const root = makeSandbox(t);
    writeManifest(root, ".codex-plugin/plugin.json", version);
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /\.codex-plugin\/plugin\.json has version .*; expected 1\.2\.3/);
  });
}

function writeMarketplace(root, manifestPath, plugins) {
  const file = path.join(root, manifestPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ name: "test-marketplace", plugins }));
}

test("the CLI accepts a marketplace whose later plugins also match the root version", (t) => {
  const root = makeSandbox(t);
  for (const manifestPath of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
    writeMarketplace(root, manifestPath, [
      { name: "agent-skills", version: VERSION },
      { name: "second-plugin", version: VERSION },
    ]);
  }
  const result = run(root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.equal(result.stdout.trim(), `All plugin manifests use version ${VERSION}.`);
});

for (const manifestPath of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
  test(`the CLI rejects a mismatched version on a later plugin in ${manifestPath}`, (t) => {
    const root = makeSandbox(t);
    writeMarketplace(root, manifestPath, [
      { name: "agent-skills", version: VERSION },
      { name: "second-plugin", version: "9.9.9" },
    ]);
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.equal(result.stdout, "");
    assert.ok(
      result.stderr.includes(`${manifestPath} plugins[1] (second-plugin) has version "9.9.9"; expected ${VERSION}`),
      result.stderr,
    );
  });

  test(`the CLI rejects a version missing from a later plugin in ${manifestPath}`, (t) => {
    const root = makeSandbox(t);
    writeMarketplace(root, manifestPath, [
      { name: "agent-skills", version: VERSION },
      { name: "second-plugin" },
    ]);
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.ok(
      result.stderr.includes(`${manifestPath} plugins[1] (second-plugin) has version <missing>; expected ${VERSION}`),
      result.stderr,
    );
  });
}

test("the CLI rejects a null later plugin in a marketplace", (t) => {
  const root = makeSandbox(t);
  writeMarketplace(root, ".claude-plugin/marketplace.json", [
    { name: "agent-skills", version: VERSION },
    null,
  ]);
  const result = run(root);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(
    result.stderr.includes(`.claude-plugin/marketplace.json plugins[1] has version <missing>; expected ${VERSION}`),
    result.stderr,
  );
});

for (const plugins of [undefined, null, {}, [], "agent-skills"]) {
  test(`the CLI rejects a marketplace with unusable plugins: ${JSON.stringify(plugins)}`, (t) => {
    const root = makeSandbox(t);
    const file = path.join(root, ".claude-plugin/marketplace.json");
    fs.writeFileSync(file, JSON.stringify({ name: "test-marketplace", plugins }));
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(
      result.stderr,
      /\.claude-plugin\/marketplace\.json has no plugins array to validate against 1\.2\.3/,
    );
  });
}

for (const version of ["", "   ", 123, {}, "not-a-version", "v1.2.3", "1.2", "01.2.3"]) {
  test(`the CLI rejects an invalid root plugin.json version: ${JSON.stringify(version)}`, (t) => {
    const root = makeSandbox(t);
    writeManifest(root, "plugin.json", version);
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    if (version === "") {
      assert.match(result.stderr, /plugin\.json is missing a version field/);
    } else {
      assert.match(result.stderr, /plugin\.json version must be a semantic version \(x\.y\.z\); got /);
    }
  });
}

for (const version of ["1.2.3-beta.1", "1.2.3+build.5", "1.2.3-rc.1+sha.abc123"]) {
  test(`the CLI accepts semantic prerelease and build metadata: ${version}`, (t) => {
    const root = makeSandbox(t);
    for (const manifestPath of manifestPaths) writeManifest(root, manifestPath, version);
    const result = run(root);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(result.stdout.trim(), `All plugin manifests use version ${version}.`);
  });
}
