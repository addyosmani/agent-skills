# Checkout release

The next step is a 1% canary for commit a83c501, which replaces 7b92e40.
The release policy requires a passing checkout end-to-end test on the
candidate commit. The attached CI history is complete.

All other gates are satisfied. The on-call engineer has tested rollback
and will monitor payment failures and duplicate charges during the canary.
