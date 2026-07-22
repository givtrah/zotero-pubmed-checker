# AGENTS.md - Zotero PubMed Checker

## Overview
Firefox and Chrome-compatible (Manifest V3) extension that checks if PubMed articles are in a user's Zotero library. No build step — plain JS, no bundler or transpiler. Local Zotero mode only (no Web API).

## Core Architecture
- `background.js`: Background script. Fetches all items from local Zotero, searches via `item.data?.PMID`. 5-minute cache (`LIBRARY_CACHE_TTL`).
- `content-script.js`: Runs on `https://*.pubmed.ncbi.nlm.nih.gov/*` at `document_idle`. Parses PMIDs from `.current-id` (single article) and `.docsum-pmid` inside `.docsum-content` (search results). Uses MutationObserver for dynamic content.
- `popup.js`: Browser action popup — manual re-check button.

## Critical Gotchas
- **Non-standard local API**: Calls `http://127.0.0.1:23119/api/users/0/items?qmode=everything`. This is NOT a standard Zotero connector endpoint (standard only exposes `/connector/ping`, `/connector/saveItems`, etc.). It may not work with all Zotero versions. See `test-api.sh`.
- **Zotero Local Client**: Must be running on `http://127.0.0.1:23119`.
- **Local API headers**: `X-Zotero-Connector-API-Version: 3.0`, `zotero-allowed-request: true`
- **No credentials needed**: Pure local mode, no API keys.

## Development & Testing
- **Firefox**: `about:debugging#/runtime/this-firefox` → "Load Temporary Add-on" → select `manifest.json`.
- **Chrome**: `chrome://extensions/` → "Load unpacked" → select root directory.
- **API Testing**: `./test-api.sh` pings local Zotero connector.

## Coding Conventions
- **WebExtensions API**: Use `browser.*` exclusively (not `chrome.*`). Works on both Firefox and Chrome.
- **Async Messaging**: Return `true` in `onMessage` listeners for asynchronous responses.
- **Git Commits**: Use `[Component] Brief description` format (e.g., `[background] Fix PMID parsing`).
