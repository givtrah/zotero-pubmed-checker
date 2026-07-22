## Zotero PubMed Checker

Automatically checks PubMed article pages and search results against your local Zotero library. Green checkmarks appear next to articles you've already saved.

### How it works

When you visit a PubMed page, the extension extracts the article's PMID (PubMed Unique Identifier). It then fetches your Zotero library and matches each item by comparing its stored PMID field. If a match is found, a checkmark is displayed next to the article title. The library is cached locally for five minutes to avoid repeated requests.

### Features
- Works on single PubMed article pages and search result listings
- Auto-detects dynamically loaded search results
- Popup button for manual re-check
- Fully local — no accounts, no cloud, no API keys

### Requirements
- Mozilla Firefox
- Zotero desktop application running
- "Allow other applications on this computer to communicate with Zotero" enabled in Zotero preferences (Tools > Settings > General). This is required even if you have the official Zotero Connector installed.
