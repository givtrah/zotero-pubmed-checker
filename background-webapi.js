
// background.js - Handles API calls and communication between scripts.

// Main message listener for all incoming requests
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Command from content script to check a list of PMIDs automatically
    if (request.command === "batchCheckZotero") {
        handleBatchCheck(request.pmids, sendResponse);
        return true; // Indicates asynchronous response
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

// Function to call the Zotero API for a single PMID
async function checkIfInZotero(pmid) {
    try {
        const { zoteroUserId, zoteroApiKey } = await browser.storage.sync.get(["zoteroUserId", "zoteroApiKey"]);

        if (!zoteroUserId || !zoteroApiKey) {
            return { status: 'error', message: 'Zotero User ID or API Key not set.' };
        }

//        const url = `https://api.zotero.org/users/${zoteroUserId}/items?q=${pmid}&itemType=-attachment&tag=-trash`;



// 1. Construct the specific search term: "PMID: [the number]"
        // This phrase is likely indexed by Zotero's 'everything' mode.
        const specificQuery = `PMID: ${pmid}`;
        
        // 2. URL-encode the specific query string
        const encodedQuery = encodeURIComponent(specificQuery);

        // 3. Construct the final URL with the corrected parameters:
        // - q=${encodedQuery}: The search phrase.
        // - qmode=everything: Instructs Zotero to search all indexed fields (including Extra/full-text).
        // - itemType=-attachment: Excludes attachments.
        // - tag=-trash: Excludes items in the trash.
        const url = `https://api.zotero.org/users/${zoteroUserId}/items?q=${encodedQuery}&qmode=everything&itemType=-attachment&tag=-trash`;



        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Zotero-API-Version': '3',
                'Authorization': `Bearer ${zoteroApiKey}`
            }
        });

        if (!response.ok) {
						console.error(`[Zotero API] Failed for PMID ${pmid}. Status: ${response.status}. Text: ${response.statusText}`);



						if (response.status === 403) {
                return { status: 'error', message: 'Forbidden. Check Zotero API key permissions.' };
            }
            if (response.status === 404) {
                 return { status: 'error', message: 'User ID or collection not found (404).' };
            }
            // Throw the error with the specific status code for better traceability
            throw new Error(`Zotero API request failed: ${response.status} (${response.statusText || 'Unknown Error'})`);

        }

        const data = await response.json();

        if (data.length > 0) {
            return { status: 'found', message: `Found in Zotero. (PMID: ${pmid})` };
        } else {
            return { status: 'notFound', message: `Not found in Zotero. (PMID: ${pmid})` };
        }
    } catch (error) {
        console.error('Zotero API check failed:', error);
        return { status: 'error', message: error.message };
    }
}

