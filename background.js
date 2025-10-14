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

/**
 * Function to call the Zotero Local Client API for a single PMID.
 * This is the robust method as it searches directly by identifier type.
 */
async function checkIfInZotero(pmid) {
    const localApiUrl = 'http://127.0.0.1:23119/connector/query';
    
    // Query object specifies the identifier type and the value
    const query = {
        'idType': 'PMID',
        'id': pmid 
    };

    try {
        const response = await fetch(localApiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(query)
        });

        if (!response.ok) {
            console.error(`[Zotero Local API] Request failed. Status: ${response.status}`);
            return { 
                status: 'error', 
                message: `Zotero local client is likely not running or the connector is blocked (Status ${response.status}).` 
            };
        }

        const data = await response.json();
        
        // The local API returns an array of matched items
        if (data && data.length > 0) {
            // Check if any returned item is NOT in the trash
            const isFound = data.some(item => !item.inTrash);
            
            if (isFound) {
                return { status: 'found', message: `Found in local Zotero library. (PMID: ${pmid})` };
            }
        }
        
        return { status: 'notFound', message: `Not found in local Zotero library. (PMID: ${pmid})` };

    } catch (error) {
        console.error('[Zotero Local API] Check failed:', error);
        // This catch block will often run if the connection to the port (23119) fails
        return { 
            status: 'error', 
            message: `Could not connect to Zotero client. Ensure it is running and 'http://127.0.0.1:23119/*' is in manifest permissions.` 
        };
    }
}
