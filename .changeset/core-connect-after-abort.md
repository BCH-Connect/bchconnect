---
"@bchconnect/core": patch
---

**Fixed** — `connect()` can be called again over a protocol right after the pending call is aborted, when no `ui` handles it.
