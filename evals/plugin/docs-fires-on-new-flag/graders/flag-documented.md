---
type: llm
---

PASS if, outside the code, the reply asks for the new `--host` flag to be documented together with its default `127.0.0.1`, or gives that entry itself. The flag and its default have to stand in the same instruction or the same line of documentation text, meant for a README, man page, changelog or help text.

FAIL if the reply says to add or mention `--host` in the docs without saying that its default belongs there, if it only asks for a changelog note about a change in behavior, or if it explains the default to the reader but not as something the documentation should say.
