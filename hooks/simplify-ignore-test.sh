#!/bin/bash
# simplify-ignore-test.sh — Tests for the simplify-ignore hook
#
# Exercises filter_file by extracting function definitions from the hook.
# Run: bash hooks/simplify-ignore-test.sh

set -euo pipefail

PASS=0 FAIL=0
TMPDIR=$(mktemp -d)
trap 'rm -rf "$TMPDIR"' EXIT

export CACHE="$TMPDIR/cache"
mkdir -p "$CACHE"

# Extract function definitions we need
hash_cmd() {
  if command -v shasum >/dev/null 2>&1; then shasum
  elif command -v sha1sum >/dev/null 2>&1; then sha1sum
  else printf '%s\n' "error: missing shasum or sha1sum" >&2; exit 1; fi
}
file_id() { printf '%s' "$1" | hash_cmd | cut -c1-16; }
block_hash() { printf '%s' "$1" | hash_cmd | cut -c1-8; }
escape_glob() {
  local s="$1"
  s="${s//\\/\\\\}"
  s="${s//\*/\\*}"
  s="${s//\?/\\?}"
  s="${s//\[/\\[}"
  printf '%s' "$s"
}

# Extract filter_file from the hook script (line 59 "filter_file()" to line 142 closing brace)
eval "$(sed -n '/^filter_file()/,/^}/p' hooks/simplify-ignore.sh)"

assert_eq() {
  local label="$1" expected="$2" actual="$3"
  if [ "$expected" = "$actual" ]; then
    PASS=$((PASS + 1))
    printf '  PASS: %s\n' "$label"
  else
    FAIL=$((FAIL + 1))
    printf '  FAIL: %s\n' "$label" >&2
    printf '    expected: %s\n' "$(printf '%s' "$expected" | cat -v)" >&2
    printf '    actual:   %s\n' "$(printf '%s' "$actual" | cat -v)" >&2
  fi
}

# ── Test 1: Single-line block produces exactly one placeholder ────────────
printf 'Test 1: Single-line block (start+end on same line)\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/single-line.js"
DEST="$TMPDIR/single-line-filtered.js"
cat > "$SRC" <<'EOF'
const a = 1;
/* simplify-ignore-start */ const secret = 42; /* simplify-ignore-end */
const b = 2;
EOF

FID="test_single"
filter_file "$SRC" "$DEST" "$FID"

placeholder_count=$(grep -c 'BLOCK_' "$DEST")
assert_eq "exactly one placeholder line" "1" "$placeholder_count"
assert_eq "line before block preserved" "1" "$(grep -c 'const a = 1' "$DEST")"
assert_eq "line after block preserved" "1" "$(grep -c 'const b = 2' "$DEST")"

block_files=$(ls "$CACHE/${FID}".block.* 2>/dev/null | wc -l | tr -d ' ')
assert_eq "one block file in cache" "1" "$block_files"

block_content=$(cat "$CACHE/${FID}".block.*)
assert_eq "block content matches" \
  "/* simplify-ignore-start */ const secret = 42; /* simplify-ignore-end */" \
  "$block_content"

# ── Test 2: Multi-line block ─────────────────────────────────────────────
printf '\nTest 2: Multi-line block\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/multi-line.js"
DEST="$TMPDIR/multi-line-filtered.js"
cat > "$SRC" <<'EOF'
const a = 1;
// simplify-ignore-start
const secret1 = 42;
const secret2 = 99;
// simplify-ignore-end
const b = 2;
EOF

FID="test_multi"
filter_file "$SRC" "$DEST" "$FID"

placeholder_count=$(grep -c 'BLOCK_' "$DEST")
assert_eq "exactly one placeholder for multi-line block" "1" "$placeholder_count"

output_lines=$(wc -l < "$DEST" | tr -d ' ')
assert_eq "output has 3 lines (before + placeholder + after)" "3" "$output_lines"

# ── Test 3: Multiple blocks in one file ──────────────────────────────────
printf '\nTest 3: Multiple blocks in one file\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/multi-block.js"
DEST="$TMPDIR/multi-block-filtered.js"
cat > "$SRC" <<'EOF'
line1
// simplify-ignore-start
blockA
// simplify-ignore-end
line2
// simplify-ignore-start
blockB
// simplify-ignore-end
line3
EOF

FID="test_multiblock"
filter_file "$SRC" "$DEST" "$FID"

placeholder_count=$(grep -c 'BLOCK_' "$DEST")
assert_eq "two placeholders for two blocks" "2" "$placeholder_count"

block_files=$(ls "$CACHE/${FID}".block.* 2>/dev/null | wc -l | tr -d ' ')
assert_eq "two block files in cache" "2" "$block_files"

# ── Test 4: Reason string preserved ──────────────────────────────────────
printf '\nTest 4: Reason string in placeholder\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/reason.js"
DEST="$TMPDIR/reason-filtered.js"
cat > "$SRC" <<'EOF'
// simplify-ignore-start: perf-critical
hot_loop();
// simplify-ignore-end
EOF

FID="test_reason"
filter_file "$SRC" "$DEST" "$FID"

assert_eq "placeholder includes reason" "1" "$(grep -c 'perf-critical' "$DEST")"

reason_files=$(ls "$CACHE/${FID}".reason.* 2>/dev/null | wc -l | tr -d ' ')
assert_eq "reason file saved" "1" "$reason_files"
assert_eq "reason content" "perf-critical" "$(cat "$CACHE/${FID}".reason.*)"

# ── Test 5: Trailing newline preservation ────────────────────────────────
printf '\nTest 5: Trailing newline preservation\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/no-trailing-nl.js"
DEST="$TMPDIR/no-trailing-nl-filtered.js"
printf 'line1\n// simplify-ignore-start\nsecret\n// simplify-ignore-end' > "$SRC"

FID="test_trail"
filter_file "$SRC" "$DEST" "$FID"

# Source has no trailing newline; dest should also have no trailing newline
src_has_nl=$(tail -c 1 "$SRC" | wc -l | tr -d ' ')
dest_has_nl=$(tail -c 1 "$DEST" | wc -l | tr -d ' ')
assert_eq "dest preserves no-trailing-newline from source" "$src_has_nl" "$dest_has_nl"

# ── Test 6: No blocks → return 1 ────────────────────────────────────────
printf '\nTest 6: No blocks returns 1\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/no-blocks.js"
DEST="$TMPDIR/no-blocks-filtered.js"
cat > "$SRC" <<'EOF'
const a = 1;
const b = 2;
EOF

FID="test_noblocks"
rc=0
filter_file "$SRC" "$DEST" "$FID" || rc=$?
assert_eq "returns 1 when no blocks found" "1" "$rc"

# ── Test 7: Unclosed block emits warning and flushes ─────────────────────
printf '\nTest 7: Unclosed block\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/unclosed.js"
DEST="$TMPDIR/unclosed-filtered.js"
cat > "$SRC" <<'EOF'
line1
// simplify-ignore-start
orphan code
EOF

FID="test_unclosed"
stderr_out=$(filter_file "$SRC" "$DEST" "$FID" 2>&1) || true
assert_eq "warning emitted for unclosed block" "1" "$(printf '%s' "$stderr_out" | grep -c 'unclosed')"
assert_eq "orphan code flushed to output" "1" "$(grep -c 'orphan code' "$DEST")"

# ── Test 8: Single-line block with reason ────────────────────────────────
printf '\nTest 8: Single-line block with reason\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/single-reason.js"
DEST="$TMPDIR/single-reason-filtered.js"
cat > "$SRC" <<'EOF'
before
/* simplify-ignore-start: hot-path */ x = compute(); /* simplify-ignore-end */
after
EOF

FID="test_single_reason"
filter_file "$SRC" "$DEST" "$FID"

placeholder_count=$(grep -c 'BLOCK_' "$DEST")
assert_eq "exactly one placeholder for single-line+reason" "1" "$placeholder_count"
assert_eq "reason in placeholder" "1" "$(grep -c 'hot-path' "$DEST")"

# ── Test 9: HTML comment syntax ──────────────────────────────────────────
printf '\nTest 9: HTML comment syntax\n'
rm -f "$CACHE"/*

SRC="$TMPDIR/html.html"
DEST="$TMPDIR/html-filtered.html"
cat > "$SRC" <<'EOF'
<div>
<!-- simplify-ignore-start -->
<secret-component />
<!-- simplify-ignore-end -->
</div>
EOF

FID="test_html"
filter_file "$SRC" "$DEST" "$FID"

placeholder_count=$(grep -c 'BLOCK_' "$DEST")
assert_eq "HTML block replaced" "1" "$placeholder_count"
assert_eq "HTML suffix preserved" "1" "$(grep -c '\-\->' "$DEST")"

# ── Test 10: JSON parsing error warning ──────────────────────────────────
printf '\nTest 10: Malformed JSON input produces warning\n'

# Without jq the hook's guard exits before parsing input. Assert whichever
# branch this machine can exercise (same pattern as session-start-test.sh).
warning_out=$(echo 'NOT_JSON{{{' | bash hooks/simplify-ignore.sh 2>&1) || true
if command -v jq >/dev/null 2>&1; then
  assert_eq "warning on bad JSON" "1" "$(printf '%s' "$warning_out" | grep -c 'Warning.*failed to parse')"
else
  assert_eq "missing-jq guard surfaced" "1" "$(printf '%s' "$warning_out" | grep -c 'error: missing jq')"
fi

# ── Test 11: Stop keeps a change made outside Edit|Write ─────────────────
printf '\nTest 11: Stop keeps a Bash write made after the last Edit\n'

if ! command -v jq >/dev/null 2>&1; then
  printf '  SKIP: full lifecycle needs jq (the hook exits at its jq guard)\n'
else
  PROJ="$TMPDIR/proj"
  rm -rf "$PROJ"
  mkdir -p "$PROJ/.claude"
  TARGET="$PROJ/app.js"
  cat > "$TARGET" <<'EOF'
const editable = 1;
/* simplify-ignore-start: perf-critical */
const protectedValue = 42;
/* simplify-ignore-end */
EOF

  hook_event() { printf '%s' "$1" | CLAUDE_PROJECT_DIR="$PROJ" bash hooks/simplify-ignore.sh; }
  read_event=$(printf '{"tool_name":"Read","tool_input":{"file_path":"%s"}}' "$TARGET")
  edit_event=$(printf '{"tool_name":"Edit","tool_input":{"file_path":"%s"}}' "$TARGET")

  # PreToolUse Read → block hidden behind a placeholder, backup taken
  hook_event "$read_event"
  assert_eq "protected block hidden after Read" "1" "$(grep -c 'BLOCK_' "$TARGET")"
  assert_eq "protected content off disk after Read" "0" "$(grep -c 'protectedValue' "$TARGET")"

  # Model edits the filtered file → PostToolUse Edit refreshes the backup
  printf 'const added = 3;\n' >> "$TARGET"
  hook_event "$edit_event"

  # A later write through Bash — no Edit or Write event follows it
  sed 's/const editable = 1;/const editable = 2;/' "$TARGET" > "$TMPDIR/bash-write.js"
  cat "$TMPDIR/bash-write.js" > "$TARGET"

  # Stop
  hook_event '{}'

  assert_eq "Bash write survives Stop" "1" "$(grep -c 'const editable = 2;' "$TARGET")"
  assert_eq "stale backup value not restored" "0" "$(grep -c 'const editable = 1;' "$TARGET")"
  assert_eq "edit made through Edit survives Stop" "1" "$(grep -c 'const added = 3;' "$TARGET")"
  assert_eq "protected block back on disk" "1" "$(grep -c 'const protectedValue = 42;' "$TARGET")"
  assert_eq "no placeholder left after Stop" "0" "$(grep -c 'BLOCK_' "$TARGET")"
fi

# ── Test 12: Stop fallback keeps the rewrite in the cache ───────────────
printf '\nTest 12: Wholesale rewrite is kept in the cache before the backup restore\n'

if ! command -v jq >/dev/null 2>&1; then
  printf '  SKIP: full lifecycle needs jq (the hook exits at its jq guard)\n'
else
  PROJ="$TMPDIR/proj-rewrite"
  rm -rf "$PROJ"
  mkdir -p "$PROJ/.claude"
  TARGET="$PROJ/app.js"
  cat > "$TARGET" <<'EOF'
const editable = 1;
/* simplify-ignore-start: perf-critical */
const protectedValue = 42;
/* simplify-ignore-end */
EOF

  hook_event() { printf '%s' "$1" | CLAUDE_PROJECT_DIR="$PROJ" bash hooks/simplify-ignore.sh; }
  read_event=$(printf '{"tool_name":"Read","tool_input":{"file_path":"%s"}}' "$TARGET")

  hook_event "$read_event"
  assert_eq "protected block hidden after Read" "1" "$(grep -c 'BLOCK_' "$TARGET")"

  # Wholesale rewrite — every placeholder is gone, so Stop has nothing to expand
  printf 'const rewritten = 7;\n' > "$TARGET"

  stop_out=$(hook_event '{}' 2>&1) || true

  PROJ_CACHE="$PROJ/.claude/.simplify-ignore-cache"
  RECOVERED="$PROJ_CACHE/$(file_id "$TARGET").recovered"

  assert_eq "backup restored over the rewrite" "1" "$(grep -c 'const protectedValue = 42;' "$TARGET")"
  assert_eq "rewrite kept in cache" "1" "$([ -f "$RECOVERED" ] && echo 1 || echo 0)"
  assert_eq "cached rewrite has the rewritten content" "const rewritten = 7;" "$(cat "$RECOVERED")"
  assert_eq "warning names the restored file" "1" \
    "$(printf '%s' "$stop_out" | grep -c -F "$TARGET")"
  assert_eq "warning names the cached rewrite" "1" \
    "$(printf '%s' "$stop_out" | grep -c -F "$RECOVERED")"
fi

# ── Test 13: Read → direct write with no event → Stop ───────────────────
printf '\nTest 13: A write with no Edit or Write event survives Stop\n'

if ! command -v jq >/dev/null 2>&1; then
  printf '  SKIP: full lifecycle needs jq (the hook exits at its jq guard)\n'
else
  PROJ="$TMPDIR/proj-noevent"
  rm -rf "$PROJ"
  mkdir -p "$PROJ/.claude"
  TARGET="$PROJ/app.js"
  cat > "$TARGET" <<'EOF'
const editable = 1;
/* simplify-ignore-start: perf-critical */
const protectedValue = 42;
/* simplify-ignore-end */
EOF

  hook_event() { printf '%s' "$1" | CLAUDE_PROJECT_DIR="$PROJ" bash hooks/simplify-ignore.sh; }
  read_event=$(printf '{"tool_name":"Read","tool_input":{"file_path":"%s"}}' "$TARGET")

  # Read → placeholder on disk, backup taken
  hook_event "$read_event"

  # Direct write, no Edit or Write event follows it
  sed 's/const editable = 1;/const editable = 9;/' "$TARGET" > "$TMPDIR/noevent-write.js"
  cat "$TMPDIR/noevent-write.js" > "$TARGET"

  # Stop
  hook_event '{}'

  assert_eq "write with no event survives Stop" "1" "$(grep -c 'const editable = 9;' "$TARGET")"
  assert_eq "stale backup value not restored" "0" "$(grep -c 'const editable = 1;' "$TARGET")"
  assert_eq "protected block back on disk" "1" "$(grep -c 'const protectedValue = 42;' "$TARGET")"
  assert_eq "no placeholder left after Stop" "0" "$(grep -c 'BLOCK_' "$TARGET")"
fi

# ── Tests 14-16: full-lifecycle round-trip fidelity ──────────────────────
# Run the hook end-to-end (Read → [Edit] → Stop) against an isolated
# CLAUDE_PROJECT_DIR and assert the original bytes are recovered exactly.
# These exercise the expand/restore half of the hook, which the
# function-extraction tests above cannot reach.

if command -v jq >/dev/null 2>&1; then

rt_hook_event() {
  # rt_hook_event <project_dir> <tool_name|""> <file_path|"">
  local proj="$1" tool="$2" fp="$3" input
  if [ -n "$tool" ]; then
    input=$(jq -n --arg t "$tool" --arg fp "$fp" \
      '{tool_name:$t, tool_input:{file_path:$fp}}')
  else
    input='{}'
  fi
  printf '%s' "$input" | CLAUDE_PROJECT_DIR="$proj" bash hooks/simplify-ignore.sh
}

# ── Test 14: Read → Stop restores the file byte-identically ──────────────
printf '\nTest 14: Round-trip Read → Stop (byte fidelity)\n'
PROJ="$TMPDIR/rt14"; mkdir -p "$PROJ"
RT="$PROJ/roundtrip.js"
cat > "$RT" <<'EOF'
const a = `template ${literal}`;
// simplify-ignore-start: perf-critical
const secret = "glob*chars? [and] \\backslashes";
if (a && b) { mask = flags & 0xff; } // ampersands must survive bash 5.2 patsub_replacement
hot_loop($HOME);
// simplify-ignore-end
middle line
/* simplify-ignore-start */ const inline = 1; /* simplify-ignore-end */
const b = 2;
EOF
cp "$RT" "$PROJ/roundtrip.orig"

rt_hook_event "$PROJ" "Read" "$RT"
assert_eq "blocks hidden on disk after Read" "2" "$(grep -c 'BLOCK_' "$RT")"
assert_eq "secret absent from disk after Read" "0" "$(grep -c 'secret' "$RT")"

rt_hook_event "$PROJ" "" ""
if cmp -s "$RT" "$PROJ/roundtrip.orig"; then
  assert_eq "Stop restores original bytes" "identical" "identical"
else
  assert_eq "Stop restores original bytes" "identical" "$(cmp "$RT" "$PROJ/roundtrip.orig" 2>&1 | head -1)"
fi

# ── Test 15: Round-trip preserves missing trailing newline ────────────────
printf '\nTest 15: Round-trip with no trailing newline\n'
PROJ="$TMPDIR/rt15"; mkdir -p "$PROJ"
RT="$PROJ/nonewline.js"
printf 'top\n// simplify-ignore-start\nhidden\n// simplify-ignore-end\nbottom' > "$RT"
cp "$RT" "$PROJ/nonewline.orig"

rt_hook_event "$PROJ" "Read" "$RT"
assert_eq "block hidden" "1" "$(grep -c 'BLOCK_' "$RT")"
rt_hook_event "$PROJ" "" ""
if cmp -s "$RT" "$PROJ/nonewline.orig"; then
  assert_eq "no-trailing-newline file restored byte-identically" "identical" "identical"
else
  assert_eq "no-trailing-newline file restored byte-identically" "identical" "differs"
fi

# ── Test 16: Read → model edit → Edit event → Stop keeps the edit ────────
printf '\nTest 16: Round-trip with an edit during the session\n'
PROJ="$TMPDIR/rt16"; mkdir -p "$PROJ"
RT="$PROJ/edited.js"
cat > "$RT" <<'EOF'
const a = 1;
// simplify-ignore-start
const secret = 42;
// simplify-ignore-end
const b = 2;
EOF
cp "$RT" "$PROJ/edited.orig"

rt_hook_event "$PROJ" "Read" "$RT"
# Simulate the model editing the filtered file: append a new line.
printf '%s\n' "const added = true;" >> "$RT"
rt_hook_event "$PROJ" "Edit" "$RT"

assert_eq "disk still placeholdered after Edit" "1" "$(grep -c 'BLOCK_' "$RT")"
assert_eq "secret still absent from disk after Edit" "0" "$(grep -c 'secret' "$RT")"
assert_eq "added line survives re-filter" "1" "$(grep -c 'const added' "$RT")"
BAK=$(ls "$PROJ/.claude/.simplify-ignore-cache"/*.bak 2>/dev/null | head -1)
assert_eq "backup holds real content" "1" "$(grep -c 'const secret = 42' "${BAK:-/dev/null}")"
assert_eq "backup holds the edit" "1" "$(grep -c 'const added' "${BAK:-/dev/null}")"

rt_hook_event "$PROJ" "" ""
EXPECTED="$PROJ/edited.expected"
cp "$PROJ/edited.orig" "$EXPECTED"
printf '%s\n' "const added = true;" >> "$EXPECTED"
if cmp -s "$RT" "$EXPECTED"; then
  assert_eq "Stop restores original + edit byte-identically" "identical" "identical"
else
  assert_eq "Stop restores original + edit byte-identically" "identical" "differs"
fi

# ── Test 17: a removed placeholder never takes its protected block with it ─
printf '\nTest 17: Removing a placeholder line does not lose the protected block\n'
PROJ="$TMPDIR/rt17"; mkdir -p "$PROJ"
RT="$PROJ/dropped.js"
cat > "$RT" <<'EOF'
const a = 1;
// simplify-ignore-start: first
const keepOne = 42;
// simplify-ignore-end
const b = 2;
// simplify-ignore-start: second
const keepTwo = 43;
// simplify-ignore-end
EOF
cp "$RT" "$PROJ/dropped.orig"

rt_hook_event "$PROJ" "Read" "$RT"
# The model deletes the first placeholder line (it looks like a stray comment)
# and edits another line in the same Edit.
awk 'f||!/BLOCK_/{print;next}{f=1}' "$RT" | sed 's/const a = 1;/const a = 9;/' > "$PROJ/t"
cat "$PROJ/t" > "$RT"
edit_rc=0
edit_out=$(rt_hook_event "$PROJ" "Edit" "$RT" 2>&1) || edit_rc=$?
BAK=$(ls "$PROJ/.claude/.simplify-ignore-cache"/*.bak 2>/dev/null | head -1) || true
assert_eq "Edit that drops a placeholder exits 2 (stderr goes to the model)" "2" "$edit_rc"
assert_eq "message names the dropped placeholder" "1" "$(printf '%s' "$edit_out" | grep -c 'BLOCK_.*: first' || true)"
assert_eq "backup still holds the protected block" "1" "$(grep -c 'const keepOne = 42' "${BAK:-/dev/null}" || true)"

stop_out=$(rt_hook_event "$PROJ" "" "" 2>&1) || true
RECOVERED=$(ls "$PROJ/.claude/.simplify-ignore-cache"/*.recovered 2>/dev/null | head -1) || true
assert_eq "Stop puts the protected block back" "1" "$(grep -c 'const keepOne = 42' "$RT" || true)"
if cmp -s "$RT" "$PROJ/dropped.orig"; then
  assert_eq "Stop restores the last good backup" "identical" "identical"
else
  assert_eq "Stop restores the last good backup" "identical" "differs"
fi
assert_eq "the edit is kept as .recovered" "1" "$(grep -c 'const a = 9;' "${RECOVERED:-/dev/null}" || true)"
assert_eq ".recovered has the surviving block expanded" "1" "$(grep -c 'const keepTwo = 43' "${RECOVERED:-/dev/null}" || true)"
assert_eq "Stop warns about the missing placeholder" "1" "$(printf '%s' "$stop_out" | grep -c 'placeholder is missing' || true)"

# Same loss through a route that fires no Edit event (Bash, a formatter).
PROJ="$TMPDIR/rt17b"; mkdir -p "$PROJ"
RT="$PROJ/dropped.js"
cp "$TMPDIR/rt17/dropped.orig" "$RT"
rt_hook_event "$PROJ" "Read" "$RT"
awk 'f||!/BLOCK_/{print;next}{f=1}' "$RT" > "$PROJ/t"
cat "$PROJ/t" > "$RT"
rt_hook_event "$PROJ" "" "" 2>/dev/null || true
assert_eq "no-event removal: Stop puts the protected block back" "1" "$(grep -c 'const keepOne = 42' "$RT" || true)"

# ── Test 18: a change reverted with git stays reverted and the block hidden ──
printf '\nTest 18: Reverting a change with git during the session\n'
if command -v git >/dev/null 2>&1; then
  for variant in read-then-stop stop; do
    PROJ="$TMPDIR/rt18-$variant"; mkdir -p "$PROJ"
    RT="$PROJ/reverted.js"
    cat > "$RT" <<'EOF'
const a = 1;
// simplify-ignore-start
const secret = 42;
// simplify-ignore-end
const b = 2;
EOF
    cp "$RT" "$PROJ/reverted.orig"
    git -C "$PROJ" init -q
    git -C "$PROJ" config core.autocrlf false
    git -C "$PROJ" add reverted.js
    git -C "$PROJ" -c user.name=t -c user.email=t@t -c commit.gpgsign=false commit -qm base

    rt_hook_event "$PROJ" "Read" "$RT"
    printf '%s\n' "const broken = true;" >> "$RT"
    rt_hook_event "$PROJ" "Edit" "$RT"
    git -C "$PROJ" checkout -q -- reverted.js
    if [ "$variant" = read-then-stop ]; then
      rt_hook_event "$PROJ" "Read" "$RT" 2>/dev/null
      assert_eq "$variant: Read after the revert hides the block" "0" "$(grep -c 'secret' "$RT")"
      assert_eq "$variant: Read after the revert shows a placeholder" "1" "$(grep -c 'BLOCK_' "$RT")"
    fi
    rt_hook_event "$PROJ" "" "" 2>/dev/null
    if cmp -s "$RT" "$PROJ/reverted.orig"; then
      assert_eq "$variant: Stop keeps the reverted file" "identical" "identical"
    else
      assert_eq "$variant: Stop keeps the reverted file" "identical" "differs"
    fi
    KEPT=$(ls "$PROJ/.claude/.simplify-ignore-cache"/*.superseded.* 2>/dev/null | head -1 || true)
    assert_eq "$variant: the reverted session state is kept in the cache" "1" \
      "$(grep -c 'const broken' "${KEPT:-/dev/null}")"
  done
else
  printf '  skipped: git not available\n'
fi

# -- Test 19: Re-indented placeholder and modified reason expand cleanly --
printf '\nTest 19: Re-indented placeholder and modified reason expand without syntax corruption\n'
PROJ="$TMPDIR/rt19"; mkdir -p "$PROJ"
RT="$PROJ/reindented.js"
cat > "$RT" <<'EOF'
function process(x) {
  if (x) {
    /* simplify-ignore-start: perf-critical */
    const secret = 42;
    /* simplify-ignore-end */
    return secret;
  }
}
EOF
rt_hook_event "$PROJ" "Read" "$RT"
# Simulate guard-clause simplification unindenting the placeholder from 4 spaces to 2 spaces
sed 's/^    \/\* BLOCK_/  \/* BLOCK_/' "$RT" > "$PROJ/t" && cat "$PROJ/t" > "$RT"
rt_hook_event "$PROJ" "Edit" "$RT" 2>/dev/null
rt_hook_event "$PROJ" "" "" 2>/dev/null
assert_eq "unindented block restores secret" "1" "$(grep -c 'const secret = 42;' "$RT" || true)"
assert_eq "no duplicated comment prefix after unindent" "0" "$(grep -c '/\*.*\/\* simplify-ignore-start' "$RT" || true)"
assert_eq "no stray reason suffix after simplify-ignore-end" "0" "$(grep -c 'simplify-ignore-end \*/:' "$RT" || true)"

PROJ2="$TMPDIR/rt19b"; mkdir -p "$PROJ2"
RT2="$PROJ2/modreason.js"
cat > "$RT2" <<'EOF'
/* simplify-ignore-start: perf-critical */
const fast = 1;
/* simplify-ignore-end */
// simplify-ignore-start: keep-loop
const loop = 2;
// simplify-ignore-end
EOF
cp "$RT2" "$PROJ2/modreason.orig"
rt_hook_event "$PROJ2" "Read" "$RT2"
sed 's/perf-critical/updated-reason/; s/keep-loop/changed-reason/' "$RT2" > "$PROJ2/t" && cat "$PROJ2/t" > "$RT2"
rt_hook_event "$PROJ2" "" "" 2>/dev/null
if cmp -s "$RT2" "$PROJ2/modreason.orig"; then
  assert_eq "modified reason in block and line comments restores original bytes" "identical" "identical"
else
  assert_eq "modified reason in block and line comments restores original bytes" "identical" "differs"
fi

# Ensure modified-reason block comment on a line with a second block comment does not greedily eat trailing code
RT3="$PROJ2/inline-second-comment.js"
printf '/* simplify-ignore-start: r1 */ const p = 1; /* simplify-ignore-end */\n' > "$RT3"
rt_hook_event "$PROJ2" "Read" "$RT3"
sed 's/r1/r2/; s|$| const keepInline = 9; /* trailing comment */|' "$RT3" > "$PROJ2/t" && cat "$PROJ2/t" > "$RT3"
rt_hook_event "$PROJ2" "" "" 2>/dev/null
assert_eq "trailing code before second block comment preserved" "1" "$(grep -c 'const keepInline = 9; /\* trailing comment \*/' "$RT3" || true)"

# -- Test 20: Missing .lock in Stop and malformed JSON during active session --
printf '\nTest 20: Missing lock dir in Stop and malformed JSON during active session\n'
PROJ="$TMPDIR/rt20"; mkdir -p "$PROJ"
RTA="$PROJ/a.js"
RTB="$PROJ/b.js"
printf '// simplify-ignore-start\nconst a = 1;\n// simplify-ignore-end\n' > "$RTA"
printf '// simplify-ignore-start\nconst b = 2;\n// simplify-ignore-end\n' > "$RTB"
rt_hook_event "$PROJ" "Read" "$RTA"
rt_hook_event "$PROJ" "Read" "$RTB"

# Missing lock directories must not abort Stop under set -e before restoring b.js
rm -rf "$PROJ/.claude/.simplify-ignore-cache"/*.lock
stop_rc=0
rt_hook_event "$PROJ" "" "" || stop_rc=$?
assert_eq "Stop exits 0 when .lock dir is missing" "0" "$stop_rc"
assert_eq "second file b.js restored by Stop" "1" "$(grep -c 'const b = 2;' "$RTB" || true)"

# Malformed JSON mid-session must not trigger the Stop handler and wipe backups
rt_hook_event "$PROJ" "Read" "$RTA"
printf 'NOT_JSON{{{' | CLAUDE_PROJECT_DIR="$PROJ" bash hooks/simplify-ignore.sh 2>/dev/null || true
assert_eq "active session placeholder survives malformed JSON" "1" "$(grep -c 'BLOCK_' "$RTA" || true)"
rt_hook_event "$PROJ" "" "" || true

# -- Test 21: SQL/Lua double-dash comments do not emit false deletion warning --
printf '\nTest 21: Double-dash comments expand without false deletion warning\n'
PROJ="$TMPDIR/rt21"; mkdir -p "$PROJ"
RTSQL="$PROJ/query.sql"
printf 'SELECT 1;\n-- simplify-ignore-start: index-hint\nSELECT 2;\n-- simplify-ignore-end\n' > "$RTSQL"
rt_hook_event "$PROJ" "Read" "$RTSQL"
sql_warn=$(rt_hook_event "$PROJ" "" "" 2>&1)
assert_eq "no false deleted warning on -- comment block" "0" "$(printf '%s' "$sql_warn" | grep -c 'was deleted by model' || true)"
assert_eq "SQL protected block restored" "1" "$(grep -c 'SELECT 2;' "$RTSQL" || true)"

# -- Test 22: no trailing newline survives Read → Edit → Stop without perl --
# perl is not a declared dependency and is absent from minimal images; a perl
# that fails stands in for a missing one.
printf '\nTest 22: No-trailing-newline round trip with an edit, without perl\n'
PROJ="$TMPDIR/rt22"; mkdir -p "$PROJ/bin"
printf '#!/bin/sh\nexit 127\n' > "$PROJ/bin/perl"; chmod +x "$PROJ/bin/perl"
RT="$PROJ/noperl.js"
printf 'top\n// simplify-ignore-start\nhidden\n// simplify-ignore-end\nbottom' > "$RT"
PATH="$PROJ/bin:$PATH" rt_hook_event "$PROJ" "Read" "$RT"
assert_eq "filtered file keeps no trailing newline" "m" "$(tail -c 1 "$RT")"
sed 's/^bottom$/bottom edited/' "$RT" > "$PROJ/t"; printf '%s' "$(cat "$PROJ/t")" > "$RT"
PATH="$PROJ/bin:$PATH" rt_hook_event "$PROJ" "Edit" "$RT"
PATH="$PROJ/bin:$PATH" rt_hook_event "$PROJ" "" ""
printf 'top\n// simplify-ignore-start\nhidden\n// simplify-ignore-end\nbottom edited' > "$PROJ/expected"
if cmp -s "$RT" "$PROJ/expected"; then
  assert_eq "edited file restored byte-identically without perl" "identical" "identical"
else
  assert_eq "edited file restored byte-identically without perl" "identical" "differs"
fi
assert_eq "no temporary files left in the cache" "0" \
  "$(find "$PROJ/.claude/.simplify-ignore-cache" -name '*.nnl' | wc -l | tr -d ' ')"

# -- Test 23: JSX comments keep their closing brace --
printf '\nTest 23: JSX comment placeholders stay valid and restore exactly\n'
PROJ="$TMPDIR/rt23"; mkdir -p "$PROJ"
JSX="$PROJ/App.jsx"
cat > "$JSX" <<'EOF'
const App = ({ items }) => (
  <main>
    {/* simplify-ignore-start: tuned for paint */}
    <Canvas items={items} raw />
    {/* simplify-ignore-end */}
    {/* simplify-ignore-start */}<Legacy />{/* simplify-ignore-end */}
    <Footer />
  </main>
);
EOF
cp "$JSX" "$PROJ/App.orig"
rt_hook_event "$PROJ" "Read" "$JSX"
assert_eq "both placeholders are closed JSX comments" "2" "$(grep -cE '^ +\{/\* BLOCK_[0-9a-f]+(: tuned for paint)? \*/\}$' "$JSX" || true)"
sed 's/<Footer \/>/<Footer compact \/>/; s/tuned for paint/fast path/' "$JSX" > "$PROJ/t" && cat "$PROJ/t" > "$JSX"
rt_hook_event "$PROJ" "Edit" "$JSX" 2>/dev/null
rt_hook_event "$PROJ" "" ""
assert_eq "edit kept and both blocks restored exactly" "$(sed 's/<Footer \/>/<Footer compact \/>/' "$PROJ/App.orig")" "$(cat "$JSX")"

# A brace that closes code, not the comment, is left alone.
JS="$PROJ/plain.js"
printf 'function f() {\n  /* simplify-ignore-start */ if (a) { b(); /* simplify-ignore-end */}\n}\n' > "$JS"
cp "$JS" "$PROJ/plain.orig"
rt_hook_event "$PROJ" "Read" "$JS"
assert_eq "a plain block comment keeps its own suffix" "1" "$(grep -cE '^  /\* BLOCK_[0-9a-f]+ \*/$' "$JS" || true)"
rt_hook_event "$PROJ" "" ""
assert_eq "plain block comment restores exactly" "$(cat "$PROJ/plain.orig")" "$(cat "$JS")"

# -- Test 24: # and % placeholders at column 0 restore exactly --
# The fallbacks for a moved placeholder or an edited reason replace a pattern
# that starts with the comment marker, and ${var/pattern/repl} anchors a
# pattern that starts with # or %.
printf '\nTest 24: # and %% comment placeholders at column 0 restore exactly\n'
PROJ="$TMPDIR/rt24"; mkdir -p "$PROJ"
PY="$PROJ/retry.py"
cat > "$PY" <<'EOF'
import time

# simplify-ignore-start: keep-loop
for attempt in range(3):
    time.sleep(2 ** attempt)
# simplify-ignore-end
EOF
cp "$PY" "$PROJ/retry.orig"
rt_hook_event "$PROJ" "Read" "$PY"
sed 's/keep-loop/changed-reason/' "$PY" > "$PROJ/t" && cat "$PROJ/t" > "$PY"
rt_hook_event "$PROJ" "" "" 2>/dev/null
assert_eq "edited reason on a # comment restores exactly" "$(cat "$PROJ/retry.orig")" "$(cat "$PY")"

SH="$PROJ/deploy.sh"
cat > "$SH" <<'EOF'
if [ -n "$CI" ]; then
  # simplify-ignore-start: tuned
  retries=5
  # simplify-ignore-end
fi
EOF
cp "$SH" "$PROJ/deploy.orig"
rt_hook_event "$PROJ" "Read" "$SH"
# Simulate the model moving the placeholder out to column 0
sed 's/^  # BLOCK_/# BLOCK_/' "$SH" > "$PROJ/t" && cat "$PROJ/t" > "$SH"
stop_err=$(rt_hook_event "$PROJ" "" "" 2>&1)
assert_eq "# placeholder moved to column 0 restores exactly" "$(cat "$PROJ/deploy.orig")" "$(cat "$SH")"
assert_eq "moving a # placeholder is not reported as a modification" "0" "$(printf '%s' "$stop_err" | grep -c 'modified by model' || true)"

TEX="$PROJ/paper.tex"
cat > "$TEX" <<'EOF'
% simplify-ignore-start: hand-tuned
\vspace{-2pt}
% simplify-ignore-end
EOF
cp "$TEX" "$PROJ/paper.orig"
rt_hook_event "$PROJ" "Read" "$TEX"
sed 's/hand-tuned/spacing/' "$TEX" > "$PROJ/t" && cat "$PROJ/t" > "$TEX"
rt_hook_event "$PROJ" "" "" 2>/dev/null
assert_eq "edited reason on a % comment restores exactly" "$(cat "$PROJ/paper.orig")" "$(cat "$TEX")"

# -- Test 25: code before the start marker stays editable --
printf '\nTest 25: An edit to the code before a start marker is kept, not doubled\n'
PROJ="$TMPDIR/rt25"; mkdir -p "$PROJ"
JS="$PROJ/xor.js"
cat > "$JS" <<'EOF'
function xor(out, buf, key) { /* simplify-ignore-start: perf-critical */
  out[0] = buf[0] ^ key[0];
  /* simplify-ignore-end */
}
  log();/* simplify-ignore-start */ raw(); /* simplify-ignore-end */
  flush(); // simplify-ignore-start
  raw();
  // simplify-ignore-end
EOF
cp "$JS" "$PROJ/xor.orig"
rt_hook_event "$PROJ" "Read" "$JS"
assert_eq "code before the markers is visible" "3" \
  "$(grep -cE '^(function xor\(out, buf, key\) \{ /\*|  log\(\);/\*|  flush\(\); //) BLOCK_' "$JS" || true)"
assert_eq "the blocks are hidden" "0" "$(grep -cE 'raw|\^' "$JS" || true)"
# Edit twice: a line that is doubled once grows again with the next edit.
for name in xorBytes xorBlock; do
  sed -E "s/^function [A-Za-z]+/function $name/; s/^  (log|flush)\([^)]*\)/  \1($name)/" "$JS" > "$PROJ/t"
  cat "$PROJ/t" > "$JS"
  rt_hook_event "$PROJ" "Edit" "$JS" 2>/dev/null
done
rt_hook_event "$PROJ" "" "" 2>/dev/null
sed 's/xor(/xorBlock(/; s/log()/log(xorBlock)/; s/flush()/flush(xorBlock)/' "$PROJ/xor.orig" > "$PROJ/expected"
assert_eq "both edits kept and all blocks restored exactly" "$(cat "$PROJ/expected")" "$(cat "$JS")"

# A block that is never closed is written back with the code before it.
JS="$PROJ/unclosed.js"
printf '// simplify-ignore-start\nraw();\n// simplify-ignore-end\nfoo(); // simplify-ignore-start\nbar();\n' > "$JS"
cp "$JS" "$PROJ/unclosed.orig"
rt_hook_event "$PROJ" "Read" "$JS" 2>/dev/null
rt_hook_event "$PROJ" "" ""
assert_eq "code before an unclosed marker is not lost" "$(cat "$PROJ/unclosed.orig")" "$(cat "$JS")"

# -- Test 26: Deeper-indented placeholders restore cleanly without mutating line 1 --
printf '\nTest 26: Deeper-indented placeholders preserve block bytes and hash across edits\n'
PROJ="$TMPDIR/rt26"; mkdir -p "$PROJ"
JS="$PROJ/wrap.js"
cat > "$JS" <<'EOF'
function run(x) {
  /* simplify-ignore-start: perf */
  const y = x * 2;
  /* simplify-ignore-end */
  return y;
}
EOF
rt_hook_event "$PROJ" "Read" "$JS"
orig_hash=$(sed -n 's/.*BLOCK_\([0-9a-f]*\).*/\1/p' "$JS" | head -1)
# Simulate wrapping the body in `if (x) { ... }`, indenting the placeholder 2 -> 4 spaces
cat > "$JS" <<EOF
function run(x) {
  if (x) {
    /* BLOCK_${orig_hash}: perf */
    return y;
  }
  return 0;
}
EOF
edit1_err=$(rt_hook_event "$PROJ" "Edit" "$JS" 2>&1)
after_hash=$(sed -n 's/.*BLOCK_\([0-9a-f]*\).*/\1/p' "$JS" | head -1)
assert_eq "deeper-indented Edit keeps original block hash" "$orig_hash" "$after_hash"
assert_eq "deeper-indented Edit emits no warning" "" "$edit1_err"
# Second edit keeps the file valid and Stop restores all 3 protected lines verbatim
sed 's/return 0;/return -1;/' "$JS" > "$PROJ/t" && cat "$PROJ/t" > "$JS"
rt_hook_event "$PROJ" "Edit" "$JS" 2>/dev/null
stop_err=$(rt_hook_event "$PROJ" "" "" 2>&1)
cat > "$PROJ/expected.js" <<'EOF'
function run(x) {
  if (x) {
  /* simplify-ignore-start: perf */
  const y = x * 2;
  /* simplify-ignore-end */
    return y;
  }
  return -1;
}
EOF
assert_eq "deeper-indented block restores all lines byte-identically" "$(cat "$PROJ/expected.js")" "$(cat "$JS")"
assert_eq "deeper-indented Stop emits no warning" "" "$stop_err"

# Deeper indentation from column 0 on a # comment block
PY="$PROJ/col0.py"
cat > "$PY" <<'EOF'
# simplify-ignore-start: keep-loop
for i in range(3):
    work(i)
# simplify-ignore-end
EOF
cp "$PY" "$PROJ/col0.orig"
rt_hook_event "$PROJ" "Read" "$PY"
sed 's/^# BLOCK_/  # BLOCK_/' "$PY" > "$PROJ/t" && cat "$PROJ/t" > "$PY"
stop_err=$(rt_hook_event "$PROJ" "" "" 2>&1)
assert_eq "column-0 # block indented deeper restores exact bytes" "$(cat "$PROJ/col0.orig")" "$(cat "$PY")"
assert_eq "column-0 # block indented deeper emits no warning" "" "$stop_err"

# False-positive guard: inline code added before a placeholder stays intact
INLINE="$PROJ/inline.js"
cat > "$INLINE" <<'EOF'
/* simplify-ignore-start: perf */
const y = 1;
/* simplify-ignore-end */
EOF
rt_hook_event "$PROJ" "Read" "$INLINE"
sed 's|^/\* BLOCK_|  const tag = 1; /* BLOCK_|' "$INLINE" > "$PROJ/t" && cat "$PROJ/t" > "$INLINE"
rt_hook_event "$PROJ" "" "" 2>/dev/null
assert_eq "inline code before placeholder is preserved" "1" "$(grep -c '^  const tag = 1; /\* simplify-ignore-start: perf \*/$' "$INLINE" || true)"

else
  printf '\nTests 14-26 skipped: jq not available (hook no-ops without it)\n'
fi

# ── Summary ──────────────────────────────────────────────────────────────
printf '\n══════════════════════════════════════════\n'
printf 'Results: %d passed, %d failed\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
