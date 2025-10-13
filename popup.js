
// popup.js - Logic for the browser action popup.

const checkButton = document.getElementById('check-button');
const statusResultDiv = document.getElementById('status-result');

checkButton.addEventListener('click', () => {
    statusResultDiv.textContent = 'Initiating re-check...';
    statusResultDiv.style.backgroundColor = '#ffc107'; // Yellow for 'checking'
    statusResultDiv.style.color = '#212529';
    statusResultDiv.style.display = 'block';
    checkButton.disabled = true;

    // Send a message to the background script to start the check on the content page
    browser.runtime.sendMessage({ command: "checkZotero" })
      .then(response => {
          updateStatus(response);
      })
      .catch(error => {
          updateStatus({ status: 'error', message: `Error: ${error.message}` });
      })
      .finally(() => {
          checkButton.disabled = false;
      });
});

function updateStatus(result) {
    if (!result) {
        statusResultDiv.textContent = 'An unknown error occurred.';
        statusResultDiv.style.backgroundColor = '#dc3545'; // Red for error
        statusResultDiv.style.color = '#fff';
        return;
    }

    statusResultDiv.textContent = result.message;
    statusResultDiv.style.display = 'block';

    switch (result.status) {
        case 'info':
            statusResultDiv.style.backgroundColor = '#17a2b8'; // Blue for info
            statusResultDiv.style.color = '#fff';
            break;
        case 'error':
            statusResultDiv.style.backgroundColor = '#dc3545'; // Red for error
            statusResultDiv.style.color = '#fff';
            break;
        default:
             statusResultDiv.style.backgroundColor = '#6c757d'; // Grey for other
             statusResultDiv.style.color = '#fff';
    }
}

// On popup open, disable the button if not on a PubMed page
document.addEventListener('DOMContentLoaded', () => {
    browser.tabs.query({ active: true, currentWindow: true }).then(tabs => {
        const url = tabs[0] ? tabs[0].url : '';
        if (!url.includes("pubmed.ncbi.nlm.nih.gov")) {
            checkButton.disabled = true;
            statusResultDiv.textContent = 'This extension only works on PubMed pages.';
            statusResultDiv.style.backgroundColor = '#6c757d';
            statusResultDiv.style.color = '#fff';
            statusResultDiv.style.display = 'block';
        } else {
             statusResultDiv.textContent = 'Click to manually re-check this page.';
             statusResultDiv.style.display = 'block';
             statusResultDiv.style.backgroundColor = 'transparent';
             statusResultDiv.style.color = '#212529';
        }
    });
});

