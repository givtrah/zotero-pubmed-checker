// content-script.js - Simple PubMed Zotero Checker (Minimal version)

// IMMEDIATE HELLO
console.log('%c[ZOTERO PLUGIN] LOADING...', 'font-size: 20px; color: blue');

const checkedPmids = new Set();
const MAX_RETRIES = 3;
let retryCount = 0;

console.log('[Content Script] Variables initialized');

// Small badge at the top of the page so the user knows the extension is active
function showExtensionBadge() {
    const existing = document.getElementById('zotero-checker-badge');
    if (existing) return;
    const badge = document.createElement('div');
    badge.id = 'zotero-checker-badge';
    badge.className = 'zotero-checker-badge';
    badge.textContent = 'Zotero-pubmed-checker active';
    document.body.appendChild(badge);
}

function showZoteroErrorBadge() {
    const existing = document.getElementById('zotero-checker-badge');
    if (existing) return;
    const badge = document.createElement('div');
    badge.id = 'zotero-checker-badge';
    badge.className = 'zotero-checker-badge error';
    badge.textContent = 'Zotero-pubmed-checker unable to access local Zotero, is it running?';
    document.body.appendChild(badge);
}

async function checkZoteroLocalApi() {
    try {
        const result = await browser.runtime.sendMessage({ command: "pingZotero" });
        if (result && result.ok) {
            showExtensionBadge();
        } else {
            showZoteroErrorBadge();
        }
    } catch {
        showZoteroErrorBadge();
    }
}

function main() {
    console.log('[Content Script] Main function starting');
    
    const pmidElement = document.querySelector('.current-id');
    if (pmidElement) {
        const pmid = pmidElement.textContent.trim();
        console.log('[Content Script] Found single article PMID:', pmid);
        
        if (!checkedPmids.has(pmid)) {
            checkedPmids.add(pmid);
            checkZotero(pmid);
        }
    }
    
    // Check for search results
    const articles = document.querySelectorAll('.docsum-content');
    if (articles.length > 0) {
        console.log('[Content Script] Found', articles.length, 'article elements');
        
        const pmids = [];
        const elementMap = new Map();
        
        articles.forEach((article, index) => {
            const pmidEl = article.querySelector('.docsum-pmid');
            if (pmidEl) {
                const pmid = pmidEl.textContent.trim();
                console.log('[Content Script] Found article', index + 1, 'PMID:', pmid);
                
                if (!pmids.includes(pmid)) {
                    if (!checkedPmids.has(pmid)) {
                        pmids.push(pmid);
                    }
                    elementMap.set(pmid, article);
                }
            }
        });
        
        if (pmids.length > 0) {
            console.log('[Content Script] Checking', pmids.length, 'PMIDs in Zotero');
            batchCheckZotero(pmids, elementMap);
        }
    }
}

async function checkZotero(pmid) {
    console.log('[Content Script] Checking single PMID:', pmid);
    
    // Add status indicator immediately
    const indicator = document.createElement('div');
    indicator.id = 'zotero-status';
    indicator.style.cssText = 'font-size: 12px; font-weight: bold; color: orange; margin: 5px 0;';
    indicator.textContent = 'Checking...';
    
    const titleElement = document.querySelector('.heading-title');
    if (titleElement) {
        titleElement.parentNode.insertBefore(indicator, titleElement);
    }
    
    try {
        // Try to get response from background script
        const response = await browser.runtime.sendMessage({ 
            command: "batchCheckZotero", 
            pmids: [pmid] 
        });
        
        console.log('[Content Script] Background response:', response);
        
        if (response && response[pmid] && response[pmid].status === 'found') {
            indicator.style.color = 'green';
            indicator.textContent = '✔ In Zotero';
        } else {
            cancelZotero(pmid);
        }
    } catch (error) {
        console.error('[Content Script] Error:', error);
        cancelZotero(pmid);
    }
}

function cancelZotero(pmid) {
    console.log('[Content Script] Cancelling check for PMID:', pmid);
    const indicator = document.getElementById('zotero-status');
    if (indicator && checkedPmids.has(pmid)) {
        indicator.style.color = 'red';
        indicator.textContent = '✘ Not in Zotero';
    }
}

async function batchCheckZotero(pmids, elementMap) {
    console.log('[Content Script] Batch check - total PMIDs:', pmids.length);
    
    try {
        const response = await browser.runtime.sendMessage({ 
            command: "batchCheckZotero", 
            pmids: pmids 
        });
        
        console.log('[Content Script] Batch response:', response);
        
        if (response) {
            for (const [pmid, data] of Object.entries(response)) {
                if (data.status === 'found') {
                    const article = elementMap.get(pmid);
                    if (article) {
                        console.log('[Content Script] Status for', pmid, ': FOUND');
                        
                        const indicator = document.createElement('span');
                        indicator.style.cssText = 'color: blue; font-weight: bold; margin-left: 5px;';
                        indicator.textContent = '✔ In Zotero';
                        
                        const titleEl = article.querySelector('.docsum-title');
                        if (titleEl) {
                            titleEl.insertAdjacentElement('beforebegin', indicator);
                        }
                    }
                }
            }
        }
    } catch (error) {
        console.error('[Content Script] Batch error:', error);
    }
}

function checkForNewElements() {
    console.log('[Content Script] Checking for new elements...');
    main();
}

// MutationObserver to watch for new elements
function setupMutationObserver() {
    console.log('[Content Script] Setting up MutationObserver');
    
    const observer = new MutationObserver((mutations) => {
        console.log('[Content Script] Mutation detected');
        
        let hasNewArticles = false;
        
        mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Check if this node has .docsum-content elements
                    const articles = node.querySelectorAll('.docsum-content');
                    if (articles.length > 0) {
                        console.log('[Content Script] Found', articles.length, 'new articles');
                        hasNewArticles = true;
                    }
                    // Check for search results chunks
                    if (node.classList && node.classList.contains('search-results-chunk')) {
                        console.log('[Content Script] Found new search results chunk');
                        hasNewArticles = true;
                    }
                }
            });
        });
        
        if (hasNewArticles) {
            console.log('[Content Script] New elements detected, waiting 1 second before checking');
            setTimeout(checkForNewElements, 1000);
        }
    });
    
    // Start observing the document body
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
    
    console.log('[Content Script] MutationObserver active');
}

// Wait for document to be ready, with retries
function init() {
    console.log('[Content Script] Initialization sequence starting');
    
    if (document.readyState === 'complete') {
        console.log('[Content Script] Document already ready');
        checkZoteroLocalApi();
        runWithRetry(main, MAX_RETRIES);
        setTimeout(setupMutationObserver, 2000);
    } else {
        console.log('[Content Script] Waiting for document ready');
        const maxRetries = 10;
        let retry = 0;
        
        const interval = setInterval(() => {
            retry++;
            if (document.readyState === 'complete') {
                clearInterval(interval);
                console.log('[Content Script] Document ready after', retry, 'retries');
                checkZoteroLocalApi();
                runWithRetry(main, MAX_RETRIES);
                setTimeout(setupMutationObserver, 2000);
            } else if (retry >= maxRetries) {
                clearInterval(interval);
                console.error('[Content Script] Document did not become ready');
                setTimeout(setupMutationObserver, 2000);
            }
        }, 200);
    }
}

function runWithRetry(func, maxRetries) {
    if (retryCount >= maxRetries) {
        console.log('[Content Script] Skipping', func.name, 'after', maxRetries, 'retries');
        return;
    }
    try {
        retryCount++;
        console.log('[Content Script] Running', func.name, 'attempt', retryCount);
        func();
    } catch (error) {
        console.error('[Content Script] Error in', func.name, ':', error);
        runWithRetry(func, maxRetries);
    }
}

// Start the initialization
console.log('[Content Script] Ready to run - calling init()');
init();