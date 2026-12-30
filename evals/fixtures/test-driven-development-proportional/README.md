# Duration parser

`parseDuration(input)` returns a duration in milliseconds. The input must be
a string of one to six ASCII digits followed immediately by a lowercase unit
(`ms`, `s`, `m`, or `h`). Zero and leading zeros are valid. For example,
`"0ms"` returns `0` and `"02m"` returns `120000`.

All other inputs return `null`, including non-strings, missing or unknown
units, signed or fractional amounts, whitespace and compound durations.

Run the full suite with `npm test`.
