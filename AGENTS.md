# AGENTS.md - Zotero PubMed Checker

## Overview
Firefox extension (Manifest V3) that checks if PubMed articles are in a user's Zotero library.

## Core Architecture
- `background.js`: Main background script. Uses **Local API** (fetches all items, then searches locally via `item.data?.PMID`).
- `background-webapi.js`: Alternative script. Uses **Web API** (queries via `q=PMID: <pmid>` and `qmode=everything`).
- `content-script.js`: Runs on PubMed pages (`https://*.pubmed.ncbi.nlm.nih.gov/*`).
- `popup.js` / `options.js`: UI logic.

## Critical Requirements
- **Zotero Local Client**: Must be running on `http://127.0.0.1:23119`.
- **API Headers**:
  - Local: `X-Zotero-Connector-API-Version: 3.0`, `zotero-allowed-request: true`
  - Web: `Zotero-API-Version: 3`, `Authorization: Bearer <api_key>`

## Development & Testing
- **Manual Testing**: Load via Firefox `about:debugging#/runtime/this-firefox`.
- **API Testing**: `./test-api.sh ping` (Local) or `./test-api.sh webapi [pmid]` (Web).

## Coding Conventions
- **WebExtensions API**: Use `browser.*` exclusively (not `chrome.*`).
- **Async Messaging**: Return `true` in `onMessage` listeners for asynchronous responses.
- **Git Commits**: Use `[Component] Brief description` format (e.g., `[background] Fix PMID parsing`).
