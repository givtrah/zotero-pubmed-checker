# AGENTS.md - Zotero PubMed Checker

## Overview
Firefox and Chrome-compatible (Manifest V3) browser extension. Checks if PubMed articles exist in a local Zotero library. No build step — plain JS, no bundler or transpiler. Local Zotero mode only.

## Files
- `manifest.json` — MV3 manifest. Has both `scripts` (Firefox) and `service_worker` (Chrome) under `background`. Firefox ID in `browser_specific_settings.gecko.id`.
- `background.js` — Background script. Caches full Zotero library in memory (5-min TTL). Message listener handles `batchCheckZotero`, `pingZotero`, `checkZotero` commands.
- `content-script.js` — Injected on PubMed pages at `document_idle`. Parses PMIDs from `.current-id` (single article) and `.docsum-pmid` inside `.docsum-content` (search results). Uses `MutationObserver` on `document.body` with 1s debounce for dynamic content. Injects status indicators into the DOM and shows a fixed badge (`#zotero-checker-badge`). Deduplicates via `checkedPmids` Set.
- `popup.js` / `popup.html` / `popup.css` — Browser action popup with a "Check Status" button (`#check-button`) that triggers re-check. Disables button when not on a PubMed page.
- `content-style.css` — Styles for in-page status indicators and badge.
- `test-api.sh` — Shell script to ping local Zotero connector.

## Critical Gotchas
- **Non-standard Zotero endpoint**: Fetches `http://127.00.1:23119/api/users/0/items?qmode=everything`. This is NOT a documented Zotero connector endpoint. Standard endpoints are `/connector/ping`, `/connector/saveItems`, `/connector/saveSnapshot`, `/connector/selectItems`, `/connector/getTranslatorCode`. May break with Zotero updates.
- **Zotero must be running**: Local client must be active on port 23119. The content script pings `/connector/ping` on load and shows an error badge if unreachable.
- **Required headers on every request**: `X-Zotero-Connector-API-Version: 3.0`, `zotero-allowed-request: true`. Library fetch also uses `credentials: 'include'`.
- **No credentials**: Pure local mode, no API keys or Zotero Web API.
- **Host permissions**: Manifest declares `http://127.0.0.1:23119/*`, `http://127.0.0.1/*`, `http://localhost/*`, and `https://*.pubmed.ncbi.nlm.nih.gov/*`.
- **DOM injection**: Content script mutates PubMed pages — inserts `<span>` elements into article titles. CSS uses fixed positioning for the badge.

## Development
- **Firefox**: `about:debugging#/runtime/this-firefox` → "Load Temporary Add-on" → select `manifest.json`.
- **Chrome**: `chrome://extensions/` → "Load unpacked" → select root directory.
- **API Testing**: `./test-api.sh` pings local Zotero connector.

## Coding Conventions
- **WebExtensions API**: Use `browser.*` exclusively (not `chrome.*`).
- **Async Messaging**: Return `true` in `browser.runtime.onMessage` listeners for async `sendResponse`.
