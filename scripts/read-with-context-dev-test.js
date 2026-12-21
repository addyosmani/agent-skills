#!/usr/bin/env node

'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { test } = require('node:test');

const READER = join(__dirname, '../skills/source-driven-development/scripts/read-with-context-dev.sh');
const target = 'https://react.dev/reference/react/useActionState';
const citation = `${target}#parameters`;
const markdown = '## Parameters\n\nFixture: `action` and `initialState`.\n';

function installFixture(scenario) {
  const { Resolver } = require('node:dns/promises');
  Resolver.prototype.resolve4 = async () => scenario === 'private' ? ['93.184.216.34', '127.0.0.1'] : ['93.184.216.34'];
  Resolver.prototype.resolve6 = async () => {
    if (scenario === 'private-ipv6') return ['fd00::1'];
    throw Object.assign(new Error('No AAAA records in fixture'), { code: 'ENODATA' });
  };
  global.fetch = async (url, options) => {
    console.error('fixture: one Context.dev request');
    assert.equal(url, 'https://api.context.dev/v1/web/scrape');
    assert.equal(options.method, 'POST');
    assert.equal(options.redirect, 'error');
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' });
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(JSON.parse(options.body), {
      url: target,
      formats: { markdown: true },
      sharedParams: { mainContentOnly: true },
    });
    if (scenario === 'rate-limit') return new Response('service detail not for stdout', { status: 429 });
    if (scenario === 'timeout') throw new DOMException('fixture timeout', 'TimeoutError');
    if (scenario === 'bad-json') return new Response('{');

    const page = { url: target, markdown: { requested: true, success: true, data: markdown } };
    if (scenario === 'empty') page.markdown.data = ' ';
    if (scenario === 'failed-markdown') page.markdown.success = false;
    if (scenario === 'large') page.markdown.data = 'x'.repeat(128 * 1024);
    if (scenario === 'redirect-path') page.url = 'https://react.dev/reference/react/useEffect';
    if (scenario === 'redirect-origin') page.url = 'https://example.com/reference/react/useActionState';
    if (scenario === 'invalid-final-url') page.url = '/reference/react/useActionState';
    if (scenario === 'missing-final-url') delete page.url;
    return Response.json(page);
  };
}

function run(scenario, args = [citation]) {
  const result = spawnSync(process.env.BASH || 'bash', [READER, ...args], {
    cwd: tmpdir(),
    encoding: 'utf8',
    env: {
      ...process.env,
      MSYS2_ARG_CONV_EXCL: '*',
      NODE_OPTIONS: `--require=${JSON.stringify(__filename)}`,
      SDD_READER_FIXTURE: scenario,
    },
    timeout: 5000,
  });
  assert.ifError(result.error);
  return result;
}

if (process.env.SDD_READER_FIXTURE) {
  installFixture(process.env.SDD_READER_FIXTURE);
} else {
  test('reads one page from outside the skill directory and keeps the original citation', () => {
    const result = run('success');
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), { citation, markdown });
    assert.equal(result.stderr.trim(), 'fixture: one Context.dev request');
  });

  test('refuses URLs that are not public HTTPS docs before requesting Context.dev', () => {
    for (const args of [[], [citation, 'extra'], ...[
      'http://react.dev/docs', 'https://localhost/docs', 'https://intranet/docs',
      'https://[::1]/docs', 'https://127.1/docs', 'https://10.0.0.1/docs',
      'https://react.dev.internal/docs', 'https://react.dev:8080/docs',
      'https://user:password@react.dev/docs', 'https://react.dev/docs?token=sample',
    ].map(url => [url])]) {
      const result = run('success', args);
      assert.notEqual(result.status, 0, args.join(' '));
      assert.equal(result.stdout, '');
      assert.match(result.stderr, /Usage:|public HTTPS/);
      assert.doesNotMatch(result.stderr, /fixture:|user:password|token=sample/);
    }
    for (const scenario of ['private', 'private-ipv6']) {
      const result = run(scenario);
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /public IP/);
      assert.doesNotMatch(result.stderr, /fixture:/);
    }
  });

  test('reports service, timeout, malformed, empty and oversized responses without output or retry', () => {
    for (const [scenario, message] of [
      ['rate-limit', /HTTP 429/], ['timeout', /timed out/], ['bad-json', /not valid JSON/],
      ['empty', /no Markdown/], ['failed-markdown', /no Markdown/], ['large', /128 KiB/],
    ]) {
      const result = run(scenario);
      assert.notEqual(result.status, 0, scenario);
      assert.equal(result.stdout, '', scenario);
      assert.match(result.stderr, message);
      assert.equal(result.stderr.match(/fixture: one Context.dev request/g)?.length, 1);
    }
  });

  test('does not cite Markdown from a different or unverified final page', () => {
    for (const [scenario, message] of [
      ['redirect-path', /different page/], ['redirect-origin', /different page/],
      ['invalid-final-url', /valid final page URL/], ['missing-final-url', /valid final page URL/],
    ]) {
      const result = run(scenario);
      assert.equal(result.status, 1, scenario);
      assert.equal(result.stdout, '', scenario);
      assert.match(result.stderr, message);
      assert.equal(result.stderr.match(/fixture: one Context.dev request/g)?.length, 1);
    }
  });
}
