#!/bin/bash
# sdd-cache-post.sh — PostToolUse hook for WebFetch.
#
# After WebFetch, stores the response body in .claude/sdd-cache/<sha>.json
# with the current ETag / Last-Modified captured via a HEAD request so the
# pre hook can revalidate on the next fetch.
#
# Keyed by URL. The caller's prompt is stored as metadata (not part of the
# key) so a future cache hit can show what question produced the cached
# reading. Entries without ETag or Last-Modified are not cached.
#
# Dependencies: jq, curl, shasum (or sha256sum).

set -euo pipefail

command -v jq   >/dev/null 2>&1 || exit 0
command -v curl >/dev/null 2>&1 || exit 0
command -v shasum >/dev/null 2>&1 || command -v sha256sum >/dev/null 2>&1 || exit 0

if [ -t 0 ]; then INPUT="{}"; else INPUT=$(cat); fi

# Debug logging: active when SDD_CACHE_DEBUG=1 is set, or when a sentinel
# file exists at .claude/sdd-cache/.debug. Toggle with `touch` / `rm`.
dbg() {
  local dir="${CLAUDE_PROJECT_DIR:-$PWD}/.claude/sdd-cache"
  [ "${SDD_CACHE_DEBUG:-0}" = "1" ] || [ -f "$dir/.debug" ] || return 0
  mkdir -p "$dir"
  printf '%s [post] %s\n' "$(date -u +%FT%TZ)" "$*" >> "$dir/.debug.log"
}
dbg "fired, input=${INPUT:0:400}"

URL=$(printf '%s'    "$INPUT" | jq -r '.tool_input.url    // empty' 2>/dev/null || true)
PROMPT=$(printf '%s' "$INPUT" | jq -r '.tool_input.prompt // empty' 2>/dev/null || true)
if [ -z "$URL" ]; then dbg "no url in tool_input, exit"; exit 0; fi
dbg "url=$URL prompt=${PROMPT:0:80}"

# WebFetch tool_response shape (Claude Code as of 2026-04): an object with
# keys bytes, code, codeText, durationMs, result, url — content lives at
# .result. The other keys (.output / .text / .content / .body) are kept as
# defensive fallbacks in case the shape changes; jq returns empty if none
# match. The string branch handles older/custom integrations.
TOOL_RESPONSE_TYPE=$(printf '%s' "$INPUT" | jq -r '.tool_response | type' 2>/dev/null || echo "unknown")
dbg "tool_response type=$TOOL_RESPONSE_TYPE keys=$(printf '%s' "$INPUT" | jq -r 'try (.tool_response | keys | join(",")) catch "n/a"' 2>/dev/null)"

CONTENT=$(printf '%s' "$INPUT" | jq -r '
  if (.tool_response | type) == "object" then
    (.tool_response.result
     // .tool_response.output
     // .tool_response.text
     // .tool_response.content
     // .tool_response.body
     // empty)
  elif (.tool_response | type) == "string" then
    .tool_response
  else
    empty
  end
' 2>/dev/null || true)

if [ -z "$CONTENT" ]; then
  dbg "could not extract content from tool_response, exit (shape unknown)"
  exit 0
fi
dbg "extracted content bytes=${#CONTENT}"

RESPONSE_CODE=$(printf '%s' "$INPUT" | jq -r '
  if (.tool_response | type) == "object" and (.tool_response.code | type) == "number" then
    .tool_response.code
  else
    empty
  end
' 2>/dev/null || true)

case "$RESPONSE_CODE" in
  ""|2[0-9][0-9]) ;;
  *)
    dbg "tool_response.code=$RESPONSE_CODE is not 2xx, not caching"
    exit 0
    ;;
esac

# Must match the pre hook: sha256(URL), first 32 hex chars.
hash_key() {
  if command -v shasum >/dev/null 2>&1; then
    printf '%s' "$1" | shasum -a 256 | cut -c1-32
  else
    printf '%s' "$1" | sha256sum | cut -c1-32
  fi
}

# SSRF guard (#295): this HEAD request runs automatically after every
# WebFetch. Must match the pre hook's copy, which documents its limit.
url_is_public_https() {
  local host
  case "$1" in https://*) ;; *) return 1 ;; esac
  host="${1#https://}"
  host="${host%%[/?#]*}"; host="${host##*@}"; host="${host%%:*}"
  host=$(printf '%s' "$host" | tr '[:upper:]' '[:lower:]')
  case "$host" in
    ""|\[*) return 1 ;;                           # empty, IPv6 literal
    0x*|*.0x*) return 1 ;;                        # hex IPv4 forms
    *[!0-9.]*) ;;                                 # has a letter: a name
    *) return 1 ;;                                # dotted, decimal or octal IPv4
  esac
  case "${host%.}" in
    localhost|*.localhost|*.local|*.internal|metadata|metadata.*) return 1 ;;
    *.*) ;;
    *) return 1 ;;                                # single label: an intranet name
  esac
  return 0
}

if ! url_is_public_https "$URL"; then
  dbg "not a public https url, not caching"
  exit 0
fi

CACHE_DIR="${CLAUDE_PROJECT_DIR:-$PWD}/.claude/sdd-cache"
mkdir -p "$CACHE_DIR"
CACHE_FILE="$CACHE_DIR/$(hash_key "$URL").json"

# Capture validators from the origin. Redirects are not followed: a redirect
# could aim this automatic request at an internal host, and a redirected URL
# simply goes uncached. --max-redirs 0 still holds if a ~/.curlrc turns on
# -L. Strip CR so awk's paragraph mode recognises blank
# separators between response blocks.
HEAD_OUT=$(curl -sI --proto '=https' --max-redirs 0 --max-time 5 "$URL" 2>/dev/null | tr -d '\r' || true)

# Take only the final response's headers (last paragraph): an HTTPS proxy's
# CONNECT response arrives as its own block before the origin's.
FINAL_HEADERS=$(printf '%s' "$HEAD_OUT" | awk '
  BEGIN { RS = ""; last = "" }
  { last = $0 }
  END { print last }
')

# Only cache 2xx origin responses. Without -L, a 301/302 redirect or 4xx/5xx
# error page exits 0 and may still carry an ETag or Last-Modified; caching
# the followed WebFetch body under a redirect's ETag would serve stale content
# on subsequent 304s.
HEAD_STATUS=$(printf '%s' "$FINAL_HEADERS" | awk '
  NR == 1 && $1 ~ /^HTTP\/[0-9]/ && $2 ~ /^[0-9][0-9][0-9]$/ { print $2 }
  { exit }
')

case "$HEAD_STATUS" in
  2[0-9][0-9]) ;;
  *)
    dbg "HEAD status=${HEAD_STATUS:-none} is not 2xx, removing any stale entry and exit"
    rm -f "$CACHE_FILE"
    exit 0
    ;;
esac

extract_header() {
  local name="$1"
  printf '%s' "$FINAL_HEADERS" | awk -v h="$name" '
    BEGIN { FS = ":" }
    tolower($1) == tolower(h) {
      sub(/^[^:]*:[ \t]*/, "")
      sub(/[ \t]+$/, "")
      print
      exit
    }
  '
}

ETAG=$(extract_header "ETag")
LAST_MOD=$(extract_header "Last-Modified")
dbg "HEAD etag=$ETAG last_modified=$LAST_MOD"

if [ -z "$ETAG" ] && [ -z "$LAST_MOD" ]; then
  dbg "no validator from origin, removing any stale entry and exit"
  rm -f "$CACHE_FILE"
  exit 0
fi

NOW=$(date +%s)

TMP="${CACHE_FILE}.$$.tmp"
# Response bodies can exceed argv limits; read the content from stdin.
if printf '%s' "$CONTENT" | jq -Rs \
  --arg url           "$URL" \
  --arg prompt        "$PROMPT" \
  --arg etag          "$ETAG" \
  --arg last_modified "$LAST_MOD" \
  --argjson fetched_at "$NOW" \
  '{url: $url, prompt: $prompt, etag: $etag, last_modified: $last_modified, content: ., fetched_at: $fetched_at}' \
  > "$TMP"
then
  mv "$TMP" "$CACHE_FILE"
  dbg "wrote cache file $CACHE_FILE"
else
  rm -f "$TMP"
  dbg "jq failed, temp cleaned"
fi

exit 0
