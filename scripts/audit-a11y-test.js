#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');
const { fileURLToPath } = require('node:url');

const AUDIT = path.join(__dirname, '../skills/accessibility-engineering/scripts/audit-a11y.sh');

for (const mode of ['url', 'file']) {
  for (const format of ['--json', 'text']) {
    test(`accessibility audit preserves findings with a quoted temporary path (${mode}, ${format})`, () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-a11y-test-'));
      try {
        const temporary = path.join(root, "O'Brien audits \\ temp");
        const bin = path.join(root, 'bin');
        fs.mkdirSync(temporary);
        fs.mkdirSync(bin);
        // Force the returned path: macOS's bare mktemp -d may ignore TMPDIR.
        fs.writeFileSync(path.join(bin, 'mktemp'), '#!/bin/bash\nmkdir "$TMPDIR/audit"\nprintf \'%s\\n\' "$TMPDIR/audit"\n', { mode: 0o755 });
        fs.writeFileSync(path.join(bin, 'npx'), '#!/bin/bash\nexec "$AUDIT_TEST_NODE" "$AUDIT_TEST_STUB" "$@"\n', { mode: 0o755 });
        const stub = path.join(root, 'scanner.cjs');
        fs.writeFileSync(stub, `
          const fs = require('node:fs');
          const path = require('node:path');
          const args = process.argv.slice(2);
          if (args[1].startsWith('@axe-core/cli@')) {
            fs.writeFileSync(path.join(args[args.indexOf('--dir') + 1], 'axe-report.json'),
              JSON.stringify([{ violations: [{ id: 'axe-finding', impact: 'serious', help: 'Axe finding' }] }]));
          } else if (args[1].startsWith('pa11y@')) {
            fs.writeFileSync(path.join(__dirname, 'pa11y-target'), args[2]);
            console.log(JSON.stringify([{ code: 'pa11y-finding', typeCode: 2, message: 'Pa11y finding' }]));
            process.exitCode = 2;
          } else {
            throw new Error('Unexpected scanner');
          }
        `);
        const file = path.join(root, 'page #1?draft%20.html');
        const url = 'https://example.invalid/page?draft#section';
        fs.writeFileSync(file, '<html lang="en"><title>Audit fixture</title></html>');
        const result = spawnSync('bash', [AUDIT, mode, mode === 'url' ? url : file, format], {
          encoding: 'utf8',
          timeout: 10000,
          env: {
            ...process.env,
            PATH: `${bin}${path.delimiter}${process.env.PATH}`,
            TMPDIR: temporary,
            AUDIT_TEST_NODE: process.execPath,
            AUDIT_TEST_STUB: stub,
          },
        });
        assert.equal(result.status, 0, result.stdout + result.stderr);
        const target = fs.readFileSync(path.join(root, 'pa11y-target'), 'utf8');
        if (mode === 'file') assert.equal(fileURLToPath(target), file);
        else assert.equal(target, url);
        if (format === '--json') {
          const report = JSON.parse(result.stdout);
          assert.equal(report.summary.violations, mode === 'url' ? 2 : 1);
          assert.equal(report.summary.serious, mode === 'url' ? 1 : 0);
          assert.equal(report.summary.moderate, 1);
          assert.deepEqual(report.violations.map(v => v.source), mode === 'url' ? ['axe-core', 'pa11y'] : ['pa11y']);
        } else {
          assert.match(result.stdout, new RegExp(`Total violations: ${mode === 'url' ? 2 : 1}`));
          assert.match(result.stdout, /\[MODERATE\] Pa11y finding/);
          if (mode === 'url') assert.match(result.stdout, /\[SERIOUS\] Axe finding/);
        }
        assert.deepEqual(fs.readdirSync(temporary), []);
      } finally {
        fs.rmSync(root, { recursive: true, force: true });
      }
    });
  }
}

for (const mode of ['url', 'file']) {
  test(`a failed pa11y run says why, and a completed one stays quiet (${mode})`, () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-a11y-test-'));
    try {
      const page = path.join(root, 'page.html');
      fs.writeFileSync(page, '<html lang="en"><title>Audit fixture</title></html>');
      // pa11y prints to stderr either way; PA11Y_FAILS decides whether it writes a report.
      fs.writeFileSync(path.join(root, 'npx'), `#!/bin/bash
if [[ "$2" == pa11y@* ]]; then
  echo "Error: Failed to launch the browser process" >&2
  [ -n "$PA11Y_FAILS" ] && exit 1
  echo "[]"
else
  while [ "$1" != "--dir" ]; do shift; done
  echo '[{"violations": []}]' > "$2/axe-report.json"
fi
`, { mode: 0o755 });
      const audit = (fails) => spawnSync('bash', [AUDIT, mode, mode === 'url' ? 'https://example.invalid/' : page, '--json'], {
        encoding: 'utf8',
        timeout: 10000,
        env: { ...process.env, PATH: `${root}${path.delimiter}${process.env.PATH}`, PA11Y_FAILS: fails },
      });

      const failed = audit('1');
      assert.equal(failed.status, 1, failed.stdout + failed.stderr);
      assert.equal(failed.stdout, '');
      assert.match(failed.stderr, /pa11y reported:\nError: Failed to launch the browser process/);

      const completed = audit('');
      assert.equal(completed.status, 0, completed.stdout + completed.stderr);
      assert.doesNotMatch(completed.stderr, /Failed to launch/);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
}
