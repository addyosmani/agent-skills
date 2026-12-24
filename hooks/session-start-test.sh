#!/bin/bash
# session-start-test.sh - Tests for the SessionStart hook JSON payload

set -euo pipefail

tmp_payload="$(mktemp)"
trap 'rm -f "$tmp_payload"' EXIT

has_jq=0
if command -v jq >/dev/null 2>&1; then
  has_jq=1
fi

unset CDPATH
payload="$(bash hooks/session-start.sh)"
if [[ "$(CDPATH=. bash hooks/session-start.sh)" != "$payload" ]]; then
  echo 'CDPATH changed the SessionStart payload' >&2
  exit 1
fi
printf '%s' "$payload" > "$tmp_payload"

HAS_JQ="$has_jq" PAYLOAD_PATH="$tmp_payload" node <<'NODE'
const fs = require('fs');

const payload = JSON.parse(fs.readFileSync(process.env.PAYLOAD_PATH, 'utf8'));
const hasJq = process.env.HAS_JQ === '1';
const out = payload.hookSpecificOutput;

if (!out || typeof out !== 'object') {
  throw new Error('payload is missing hookSpecificOutput (hosts reject other shapes)');
}
if (out.hookEventName !== 'SessionStart') {
  throw new Error(`expected hookEventName SessionStart, got ${out.hookEventName}`);
}
if (typeof out.additionalContext !== 'string' || !out.additionalContext.trim()) {
  throw new Error('additionalContext must be a non-empty string');
}

const ctx = out.additionalContext;
if (hasJq) {
  if (!ctx.includes('agent-skills loaded.')) {
    throw new Error('additionalContext is missing startup preface');
  }
  if (!ctx.includes('# Using Agent Skills')) {
    throw new Error('additionalContext is missing using-agent-skills content');
  }
} else if (!ctx.includes('jq is required')) {
  throw new Error('additionalContext is missing jq fallback guidance');
}

console.log('session-start JSON payload OK');
NODE

# The two fallback paths were the ones that emitted the wrong shape (#465),
# and a host with jq and the meta-skill never reaches either. Run each from a
# staged copy and hold it to the same envelope.
stage="$(mktemp -d)"
trap 'rm -rf "$tmp_payload" "$stage"' EXIT
mkdir -p "$stage/hooks" "$stage/bin"
cp hooks/session-start.sh "$stage/hooks/session-start.sh"
ln -s "$(command -v dirname)" "$stage/bin/dirname"

check_fallback() {
  PAYLOAD="$1" EXPECTED="$2" node <<'NODE'
const out = JSON.parse(process.env.PAYLOAD).hookSpecificOutput;
if (!out || out.hookEventName !== 'SessionStart') {
  throw new Error(`fallback is missing the SessionStart envelope: ${process.env.PAYLOAD}`);
}
if (typeof out.additionalContext !== 'string' || !out.additionalContext.includes(process.env.EXPECTED)) {
  throw new Error(`fallback additionalContext is missing "${process.env.EXPECTED}": ${process.env.PAYLOAD}`);
}
NODE
}

# PATH holds dirname and nothing else, so jq is missing whatever the host has.
check_fallback "$(PATH="$stage/bin" "$BASH" hooks/session-start.sh)" 'jq is required'
echo 'session-start missing-jq fallback OK'

if [[ "$has_jq" == 1 ]]; then
  # The staged copy has no skills/ beside hooks/.
  check_fallback "$(bash "$stage/hooks/session-start.sh")" 'meta-skill not found'
  echo 'session-start missing-meta-skill fallback OK'
fi
