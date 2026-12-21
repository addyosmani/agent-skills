#!/bin/bash
set -e

exec node - "$@" <<'NODE'
const { Resolver } = require('node:dns/promises');
const { BlockList, isIP } = require('node:net');

const maxResponseBytes = 128 * 1024;
const blocked = new BlockList();
for (const [network, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 3],
]) blocked.addSubnet(network, bits);
for (const [network, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) {
  blocked.addSubnet(network, bits, 'ipv6');
}
const globalIPv6 = new BlockList();
globalIPv6.addSubnet('2000::', 3, 'ipv6');

class ReaderError extends Error {}

function parseTarget(citation) {
  const target = citation.split('#', 1)[0];
  if (
    citation.length > 2048 || /[\x00-\x20\x7f\\]/.test(citation) ||
    !/^https:\/\/[^/@?#]+(?:\/|$)/i.test(target) || target.includes('?') || !URL.canParse(target)
  ) throw new ReaderError('Use a public HTTPS documentation URL without credentials, a query, or a custom port.');

  const url = new URL(target);
  if (
    url.port ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) ||
    /\.(?:alt|arpa|corp|example|home|internal|invalid|lan|local|localhost|onion|test)$/.test(url.hostname)
  ) throw new ReaderError('Use a public HTTPS documentation URL without credentials, a query, or a custom port.');
  return url;
}

async function requirePublicAddresses(hostname) {
  const resolver = new Resolver({ timeout: 2000, tries: 1 });
  const noRecords = (error) => {
    if (error.code === 'ENODATA') return [];
    throw new ReaderError('Could not verify public IP addresses for the documentation host.');
  };
  const addresses = (await Promise.all([
    resolver.resolve4(hostname).catch(noRecords),
    resolver.resolve6(hostname).catch(noRecords),
  ])).flat();
  if (!addresses.length || addresses.some((address) => isIP(address) === 6
    ? !globalIPv6.check(address, 'ipv6') || blocked.check(address, 'ipv6')
    : isIP(address) !== 4 || blocked.check(address)
  )) throw new ReaderError('The documentation host must resolve only to public IP addresses.');
}

async function readMarkdown(response, requestedUrl) {
  if (!response.ok) {
    response.body?.cancel().catch(() => {});
    throw new ReaderError('Context.dev returned HTTP ' + response.status + '.');
  }

  const chunks = [];
  let bytes = 0;
  for await (const chunk of response.body ?? []) {
    bytes += chunk.byteLength;
    if (bytes > maxResponseBytes) throw new ReaderError('Context.dev response exceeded 128 KiB.');
    chunks.push(chunk);
  }

  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ReaderError('Context.dev response was not valid JSON.');
  }
  const markdown = data?.markdown?.data;
  if (data?.markdown?.success !== true || typeof markdown !== 'string' || !markdown.trim()) {
    throw new ReaderError('Context.dev returned no Markdown.');
  }
  if (typeof data.url !== 'string' || !URL.canParse(data.url)) {
    throw new ReaderError('Context.dev did not report a valid final page URL.');
  }
  if (new URL(data.url).href !== requestedUrl) {
    throw new ReaderError('Context.dev reached a different page. Verify the official URL before citing it.');
  }
  return markdown;
}

async function main() {
  const [, , citation, ...extra] = process.argv;
  if (!citation || extra.length) throw new ReaderError('Usage: read-with-context-dev.sh <public-https-url>');
  const url = parseTarget(citation);
  await requirePublicAddresses(url.hostname);

  const signal = AbortSignal.timeout(20_000);
  try {
    const response = await fetch('https://api.context.dev/v1/web/scrape', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.href, formats: { markdown: true }, sharedParams: { mainContentOnly: true } }),
      redirect: 'error',
      signal,
    });
    const markdown = await readMarkdown(response, url.href);
    console.log(JSON.stringify({ citation, markdown }));
  } catch (error) {
    if (error instanceof ReaderError) throw error;
    throw new ReaderError(signal.aborted || error.name === 'TimeoutError'
      ? 'Context.dev request timed out.'
      : 'Could not read the page through Context.dev.');
  }
}

main().catch((error) => {
  console.error(error instanceof ReaderError ? error.message : 'Could not read the documentation page.');
  process.exitCode = 1;
});
NODE
