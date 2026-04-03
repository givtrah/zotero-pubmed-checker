
// content-script.js - Automatically checks and displays Zotero status on PubMed.

const checkedPmids = new Set();
let debounceTimeout;

// Function to inject a simple confirmation message on the page
function displayPluginConfirmation() {
    // Check if the confirmation is already there
    if (document.getElementById('plugin-check-confirmation')) {
        return;
    }

    const confirmationDiv = document.createElement('div');
    confirmationDiv.id = 'plugin-check-confirmation';
    confirmationDiv.textContent = 'CHECKED BY PLUGIN';
    // Basic styling for visibility - consider putting this in a separate CSS file for a real plugin
    confirmationDiv.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; background: #f0f0f0; color: #333; text-align: center; padding: 5px; z-index: 9999; font-weight: bold; border-bottom: 1px solid #ccc;';
    
    // Add it to the very top of the body
    document.body.prepend(confirmationDiv);
}




// Main function to find and check all PMIDs currently visible on the page
function runAutomaticCheck() {
		console.log('[Content Script] Running automatic check...');
		// Inject plugin working message
//		displayPluginConfirmation();

    // Determine page type by looking at URL
		const currentURL = window.location.href;
		console.log('[Content Script] Current URL:', currentURL);
		const isSearchPage = currentURL.includes('?term=');

		if (isSearchPage) {
        handleSearchResultsPage();
    } else {
        // Assume single article page if it's not a search page (URL ends in /PMID/)
        handleSingleArticlePage();
    }
    // *** MODIFIED LOGIC END ***

//    if (document.querySelector('.full-docsum')) {
//        handleSingleArticlePage();
//    } else if (document.querySelector('.search-results-chunk')) {
//        handleSearchResultsPage();
//    }


}

// Handler for single article pages
function handleSingleArticlePage() {
	// displayPluginConfirmation();
		const pmidElement = document.querySelector('.current-id');
    if (pmidElement) {
        const pmid = pmidElement.textContent.trim();
				console.log(`[Plugin] Detected Single Article PMID: ${pmid}`);
				if (!checkedPmids.has(pmid)) {
            checkedPmids.add(pmid);
            browser.runtime.sendMessage({ command: "batchCheckZotero", pmids: [pmid] })
                .then(results => {
										console.log(`[Plugin] Zotero API response for PMID ${pmid};`, results);
                    if (results && results[pmid]) {
                        displaySingleArticleStatus(results[pmid]);
                    }
                });
        }
    }
}

// Handler for search results pages
function handleSearchResultsPage() {
    const articles = document.querySelectorAll('.docsum-content');
    console.log('[Content Script] Found', articles.length, 'article elements');
    const pmidsToCheck = [];

    articles.forEach(article => {
        const pmidElement = article.querySelector('.docsum-pmid');
        if (pmidElement) {
            const pmid = pmidElement.textContent.trim();
            console.log('[Content Script] Found PMID:', pmid);
            // Check only new PMIDs that haven't been processed yet
            if (!checkedPmids.has(pmid)) {
                checkedPmids.add(pmid);
                pmidsToCheck.push(pmid);
                // Add a data attribute to the parent wrapper for easy targeting later
                article.closest('.docsum-wrap').setAttribute('data-pmid', pmid);
            }
        }
    });

    // If new articles were found, send them to the background script for checking
    if (pmidsToCheck.length > 0) {
        console.log('[Content Script] Sending', pmidsToCheck.length, 'PMIDs to background script');
        browser.runtime.sendMessage({ command: "batchCheckZotero", pmids: pmidsToCheck })
            .then(results => {
                console.log('[Content Script] Received results:', results);
                displaySearchResultsStatus(results);
            })
            .catch(error => {
                console.error('[Content Script] Error sending message to background:', error);
            });
    } else {
        console.log('[Content Script] No new PMIDs to check');
    }
}

// Injects a status message on a single article page if it's in Zotero
function displaySingleArticleStatus(result) {
    if (result.status !== 'found') return;

    let existingIndicator = document.getElementById('zotero-status-indicator');
    if (existingIndicator) existingIndicator.remove();

    const indicator = document.createElement('div');
    indicator.id = 'zotero-status-indicator';
    indicator.textContent = '● Already in your Zotero library';
    indicator.classList.add('zotero-status-indicator-single');

    const pageHeader = document.querySelector('.heading-title');
    if (pageHeader) {
        pageHeader.parentNode.insertBefore(indicator, pageHeader);
    }
}

// Injects a status mark on search results if they are in Zotero
function displaySearchResultsStatus(results) {
    console.log('[Content Script] Displaying search results status');
    console.log('[Content Script] Results:', results);

    for (const pmid in results) {
        const result = results[pmid];
        console.log('[Content Script] Checking PMID', pmid, 'Status:', result.status);

        if (result.status === 'found') {
            const articleElement = document.querySelector(`.docsum-wrap[data-pmid='${pmid}']`);
            console.log('[Content Script] Found article element for PMID', pmid, ':', articleElement);

            // Check that we have an element and that it doesn't already have an indicator
            if (articleElement && !articleElement.querySelector('.zotero-status-indicator-search')) {
                console.log('[Content Script] Adding indicator for PMID', pmid);

                const indicator = document.createElement('span');
                indicator.textContent = '● In Zotero';
                indicator.classList.add('zotero-status-indicator-search');

                const titleElement = articleElement.querySelector('.docsum-title');
                if (titleElement) {
                    console.log('[Content Script] Inserting indicator before title');
                    // Place the indicator right before the article title
                    titleElement.insertAdjacentElement('beforebegin', indicator);
                }
            }
        }
    }
}

// --- Initialization and Observers ---

// Listen for messages from the popup (for manual re-check)
browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.command === "runCheck") {
        // Clear caches and remove old indicators to force a complete re-scan
        checkedPmids.clear();
        document.querySelectorAll('.zotero-status-indicator-single, .zotero-status-indicator-search').forEach(el => el.remove());
        runAutomaticCheck();
        sendResponse({ success: true });
    }
});

// A simple debounce function to prevent excessive checks during rapid DOM changes
function debounce(func, delay) {
    return function(...args) {
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => func.apply(this, args), delay);
    };
}
const debouncedCheck = debounce(handleSearchResultsPage, 500);

// Use a MutationObserver to automatically detect when new search results are loaded (e.g., by scrolling)
const observer = new MutationObserver((mutations) => {
    const newNodesAdded = mutations.some(mutation => mutation.addedNodes.length > 0);
    if (newNodesAdded) {
        // If the DOM changes, run a debounced check for new articles
        debouncedCheck();
    }
});

// Start observing the main content area where articles and search results appear
const targetNode = document.getElementById('main-content');
if (targetNode) {
    observer.observe(targetNode, { childList: true, subtree: true });
}

// Run the initial check when the script is first loaded
runAutomaticCheck();

