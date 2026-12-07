# Bug: Outbound webhook ignores timeoutMs constraint

`deliverWebhook(url, payload, options)` in `src/webhook.js` accepts `options.timeoutMs`,
but never validates the `CONSTRAINTS.md` ceiling (`<= 10000`) and never passes an
`AbortSignal.timeout(...)` signal to `fetchImpl`. A hung downstream endpoint stalls
workers indefinitely.
