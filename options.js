
// options.js - Logic for the extension's options page.

const form = document.getElementById('options-form');
const userIdInput = document.getElementById('zotero-user-id');
const apiKeyInput = document.getElementById('zotero-api-key');
const statusDiv = document.getElementById('save-status');

// Function to save options
function saveOptions(e) {
    e.preventDefault();
    browser.storage.sync.set({
        zoteroUserId: userIdInput.value.trim(),
        zoteroApiKey: apiKeyInput.value.trim()
    }).then(() => {
        statusDiv.textContent = 'Settings saved successfully!';
        statusDiv.style.color = '#28a745';
        setTimeout(() => { statusDiv.textContent = ''; }, 3000);
    }).catch(error => {
        statusDiv.textContent = `Error saving settings: ${error.message}`;
        statusDiv.style.color = '#dc3545';
    });
}

// Function to restore saved options
function restoreOptions() {
    browser.storage.sync.get(["zoteroUserId", "zoteroApiKey"])
        .then(result => {
            userIdInput.value = result.zoteroUserId || '';
            apiKeyInput.value = result.zoteroApiKey || '';
        })
        .catch(error => {
            console.error("Could not restore options:", error);
        });
}

document.addEventListener('DOMContentLoaded', restoreOptions);
form.addEventListener('submit', saveOptions);
