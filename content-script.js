
// content-script.js - Automatically checks and displays Zotero status on PubMed.

const checkedPmids = new Set();
let debounceTimeout;

// Main function to find and check all PMIDs currently visible on the page
function runAutomaticCheck() {
    // Determine page type by looking for unique elements
    if (document.querySelector('.full-docsum')) {
        handleSingleArticlePage();
    } else if (document.querySelector('.search-results-chunk')) {
        handleSearchResultsPage();
    }
}

// Handler for single article pages
function handleSingleArticlePage() {
    const pmidElement = document.querySelector('.current-id');
    if (pmidElement) {
        const pmid = pmidElement.textContent.trim();
        if (!checkedPmids.has(pmid)) {
            checkedPmids.add(pmid);
            browser.runtime.sendMessage({ command: "batchCheckZotero", pmids: [pmid] })
                .then(results => {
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
    const pmidsToCheck = [];

    articles.forEach(article => {
        const pmidElement = article.querySelector('.docsum-pmid');
        if (pmidElement) {
            const pmid = pmidElement.textContent.trim();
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
        browser.runtime.sendMessage({ command: "batchCheckZotero", pmids: pmidsToCheck })
            .then(results => {
                displaySearchResultsStatus(results);
            });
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
    for (const pmid in results) {
        if (results[pmid].status === 'found') {
            const articleElement = document.querySelector(`.docsum-wrap[data-pmid='${pmid}']`);
            // Check that we have an element and that it doesn't already have an indicator
            if (articleElement && !articleElement.querySelector('.zotero-status-indicator-search')) {
                const indicator = document.createElement('span');
                indicator.textContent = '● In Zotero';
                indicator.classList.add('zotero-status-indicator-search');
                
                const titleElement = articleElement.querySelector('.docsum-title');
                if (titleElement) {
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

