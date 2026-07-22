#!/usr/bin/env bash
# Test Zotero Local API connectivity
# Usage: ./test-api.sh [pmid]

PMID=${1:-37123456}

echo "Testing Zotero Local API connectivity"
echo "======================================"
echo ""
echo "Pinging Connector HTTP server:"
curl -s http://127.0.0.1:23119/connector/ping 2>&1
echo ""
echo ""
echo "Available standard endpoints:"
echo "- /connector/ping"
echo "- /connector/saveItems"
echo "- /connector/saveSnapshot"
echo "- /connector/selectItems"
echo "- /connector/getTranslatorCode"
echo ""
echo "NOTE: This extension uses a non-standard endpoint:"
echo "      /api/users/0/items?qmode=everything"
echo "      This may not work with all Zotero versions."
