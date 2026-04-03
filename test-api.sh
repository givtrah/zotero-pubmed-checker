#!/usr/bin/env bash
# Test Zotero API endpoints
# Usage: ./test-api.sh [ping|webapi] [pmid]
#
# Note: Zotero Connector HTTP server only supports:
# /connector/saveItems, /connector/saveSnapshot, /connector/selectItems,
# /connector/getTranslatorCode, /connector/ping
# It does NOT have a /connector/query endpoint.

MODE=${1:-ping}
PMID=${2:-37123456}

echo "Testing Zotero API with PMID: $PMID"
echo "===================================="
echo ""

if [ "$MODE" == "ping" ]; then
    echo "Testing Connector HTTP server availability:"
    echo ""
    curl -s http://127.0.0.1:23119/connector/ping 2>&1
    echo ""
    echo ""
    echo "Available endpoints:"
    echo "- /connector/ping"
    echo "- /connector/saveItems"
    echo "- /connector/saveSnapshot"
    echo "- /connector/selectItems"
    echo "- /connector/getTranslatorCode"
    echo ""
    echo "Note: /connector/query does NOT exist in standard Zotero."
    echo "      This extension's background.js uses a non-standard endpoint."

elif [ "$MODE" == "webapi" ]; then
    echo "Mode: Web API (requires Zotero credentials)"
    echo ""
    read -p "Enter Zotero User ID: " USER_ID
    read -p "Enter Zotero API Key: " API_KEY
    echo ""
    
    if [ -z "$USER_ID" ] || [ -z "$API_KEY" ]; then
        echo "Error: User ID and API Key are required"
        exit 1
    fi
    
    QUERY_URL="https://api.zotero.org/users/${USER_ID}/items?q=PMID:${PMID}&qmode=everything&itemType=-attachment&tag=-trash"
    
    curl -s "$QUERY_URL" \
      -H "Zotero-API-Version: 3" \
      -H "Authorization: Bearer ${API_KEY}"
    echo ""
else
    echo "Unknown mode: $MODE"
    echo "Usage: $0 [ping|webapi] [pmid]"
    exit 1
fi
