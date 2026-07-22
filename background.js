// background.js - Handles API calls and communication between scripts.

// Cache for local library items to avoid repeated API calls
let libraryItemsCache = null;
let libraryItemsCacheTime = 0;
const LIBRARY_CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache validity

// Main message listener for all incoming requests
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Command from content script to check a list of PMIDs automatically
    if (request.command === "batchCheckZotero") {
        handleBatchCheck(request.pmids, sendResponse);
        return true; // Indicates asynchronous response
    }

    // Command from content script to check if Zotero is reachable
    if (request.command === "pingZotero") {
        (async () => {
            try {
                const res = await fetch('http://127.0.0.1:23119/connector/ping', {
                    headers: {
                        'X-Zotero-Connector-API-Version': '3.0',
                        'zotero-allowed-request': 'true'
                    }
                });
                sendResponse({ ok: res.ok });
            } catch {
                sendResponse({ ok: false });
            }
        })();
        return true;
    }

    // Command from popup to initiate a manual check/re-check on the page
    if (request.command === "checkZotero") {
        browser.tabs.query({ active: true, currentWindow: true }).then(tabs => {
            const activeTab = tabs[0];
            if (activeTab && activeTab.url.includes("pubmed.ncbi.nlm.nih.gov")) {
                // Ask content script to find PMIDs and trigger the check process
                browser.tabs.sendMessage(activeTab.id, { command: "runCheck" })
                    .then(response => {
                        sendResponse({ status: 'info', message: 'Re-check initiated on page.' });
                    })
                    .catch(error => {
                        console.error("Error initiating check:", error);
                        sendResponse({ status: 'error', message: 'Could not communicate with the page.' });
                    });
            } else {
                sendResponse({ status: 'error', message: 'Not a PubMed article page.' });
            }
        });
        return true; // Indicates asynchronous response
    }
});

// Fetch the entire local Zotero library from the connector
async function fetchLibraryItems() {
    const now = Date.now();
    const localApiUrl = 'http://127.0.0.1:23119/api/users/0/items?qmode=everything';

    try {
        console.log('[Zotero Local API] Fetching library items...');

        // Check if we should use cached data
        if (libraryItemsCache && (now - libraryItemsCacheTime) < LIBRARY_CACHE_TTL) {
            console.log('[Zotero Local API] Using cached library data');
            return libraryItemsCache;
        }

        // Fetch from the Zotero connector with the required headers
        // Based on the Logseq plugin approach
        const response = await fetch(localApiUrl, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'X-Zotero-Connector-API-Version': '3.0',
                'zotero-allowed-request': 'true'
            },
            credentials: 'include'
        });

        if (response.ok) {
            const data = await response.json();
            console.log('[Zotero Local API] Successfully fetched library items:', data.length);
            libraryItemsCache = data;
            libraryItemsCacheTime = now;
            return data;
        } else {
            console.error(`[Zotero Local API] Failed to fetch library. Status: ${response.status}`);
            return null;
        }

    } catch (error) {
        console.error('[Zotero Local API] Fetch failed:', error);
        return null;
    }
}

// Handles the actual API calls for a batch of PMIDs
function handleBatchCheck(pmids, sendResponse) {
    if (!pmids || pmids.length === 0) {
        sendResponse({});
        return;
    }

    // Use Promise.all to run checks in parallel for efficiency
    Promise.all(pmids.map(pmid => checkIfInZotero(pmid)))
        .then(results => {
            const resultsMap = {};
            pmids.forEach((pmid, index) => {
                resultsMap[pmid] = results[index];
            });
            sendResponse(resultsMap);
        })
        .catch(error => {
            console.error("Batch check failed:", error);
            const errorMap = {};
            pmids.forEach(pmid => {
                errorMap[pmid] = { status: 'error', message: 'Batch check failed.' };
            });
            sendResponse(errorMap);
        });
}

/**
 * Check if a single PMID exists in the local Zotero library.
 * This approach first fetches the entire library, then searches locally.
 */
async function checkIfInZotero(pmid) {
    // Fetch the library first (required - you can't query by single PMID)
    const items = await fetchLibraryItems();

    if (!items || !Array.isArray(items)) {
        return {
            status: 'error',
            message: 'Could not retrieve library data from Zotero.'
        };
    }

    console.log(`[Zotero Local API] Searching ${items.length} items for PMID: ${pmid}`);

    // Search for exact PMID match (case-sensitive)
    const foundItem = items.find(item => item.data?.PMID === String(pmid));

    if (foundItem) {
        return { status: 'found', message: `Found in local Zotero library. (PMID: ${pmid})` };
    }

    return { status: 'notFound', message: `Not found in local Zotero library. (PMID: ${pmid})` };
}