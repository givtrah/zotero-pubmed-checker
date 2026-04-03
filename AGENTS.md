# AGENTS.md - Browser Extension Codebase Guidelines

## Project Overview
Firefox extension that automatically checks if PubMed articles are in your Zotero library. Uses Manifest V3 with background scripts, content scripts, and popup/options pages.

## Build/Test Commands

### Testing
No build system required. This is a pure browser extension.

- **Run Lint**: `npm run lint` - Check code with configured linter
- **Run TypeCheck**: `npm run typecheck` - Type validation (if configured)
- **Single Test**: `npm test` - Run all tests with Jest/Vitest suite
- **Manual Testing**: Open PubMed pages, load extension, verify status indicators and popup functionality

### Development
- **Load in Firefox**: 
  - Open `about:debugging#/runtime/this-firefox`
  - Click "Load Temporary Add-on..."
  - Select any file in the project directory
  - For development, use "Load Add-on from Directory" if available

- **Development mode**: 
  - Open `about:debugging#/runtime/this-firefox`
  - Click "Debug" next to your extension
  - Use Firefox DevTools to inspect background page, content scripts, and popup

### Manual Testing
- Open PubMed pages (e.g., `https://pubmed.ncbi.nlm.nih.gov/`)
- Load extension and verify status indicators appear
- Test popup and options pages functionality
- Check console for any errors

## Debugging and Troubleshooting

### Common Issues
- **Content script not running**: Verify script loading by checking browser console
- **API calls failing**: Ensure Zotero Local Client is running on port 23119
- **Permissions errors**: Check browser.storage.sync and script injection permissions in manifest
- **Message passing errors**: Verify commands match between sender and receiver in message handlers

### Debugging Tips
- Open browser console (F12) on the relevant page (new tab or popup)
- Use `console.log`, `console.error` with descriptive context for debugging
- Check `browser.runtime.lastError` for message passing errors
- Inspect manifest.json to verify all required permissions are granted

## File Structure
- `background.js` - Main background script for API calls and messaging
- `background-webapi.js` - Alternative background script using Zotero Web API
- `content-script.js` - Runs on PubMed pages to detect and check articles
- `popup.js` - Popup page logic for manual re-checks
- `options.js` - Options page logic for API configuration
- `manifest.json` - Extension manifest (V3)
- `*.css` - Styles for popup, options, and content injection

## Code Style Guidelines

### General
- Use `browser.*` APIs (Firefox WebExtensions API) instead of `chrome.*`
- Follow async/await pattern for API calls
- Always handle errors with try/catch or .catch()
- Use `browser.runtime.getURL()` for static resources (not implemented yet)

### Naming Conventions
- Functions: camelCase (e.g., `handleBatchCheck`, `checkIfInZotero`)
- Variables: camelCase (e.g., `checkedPmids`, `debounceTimeout`)
- Constants: UPPER_SNAKE_CASE (e.g., `localApiUrl`)
- CSS classes: kebab-case with prefix (e.g., `zotero-status-indicator-single`)

### HTML/CSS
- Use double quotes for attributes
- Indent with 4 spaces
- CSS: Use kebab-case for class names
- CSS: Keep styles minimal, prioritize system fonts

### JavaScript
- Use `const` by default, `let` when reassignment needed
- Avoid `var`
- Use template literals for string interpolation: ``Zotero API: ${error.message}``
- Use optional chaining: `data?.length`
- Use nullish coalescing where appropriate: `result.zoteroUserId || ''`

### Error Handling
- Always log errors with context: `console.error('[Component] Message:', error)`
- Return user-friendly messages for API errors
- Check response status before parsing JSON
- Handle connection failures (Zotero client not running, network errors)

### Imports/Modules
- No ES6 imports/exports used
- Scripts loaded via manifest.json in order
- All scripts share global `browser` object
- No external dependencies

### Comment Convention
- Use JSDoc for functions: `/** Function description */`
- Explain WHY more than WHAT
- Comment security-sensitive code (API URLs, credentials)

## Git Commit Messages
Format: `[Component] Brief description of change`
Examples:
- `[background] Fix PMID parsing for search results`
- `[popup] Add disabled state for non-PubMed pages`
- `[manifest] Add 127.0.0.1:23119 to host_permissions`

## Deployment
- For production: Create a signed XPI using `web-ext` or Firefox Add-ons Builder
- Use version bump: Update `version` field in manifest.json
- Test thoroughly before publishing to test-only or production channel
- Include all necessary images in `icons/` directory

## Cursor / Copilot Guidelines

### Cursor Customization
If using Cursor IDE:
- Add project rules to `.cursor/rules/` or create `.cursorrules` file
- Include rules for browser extension development patterns
- Document custom snippet configurations for WebExtensions API

### GitHub Copilot Instructions
Place instructions in `.github/copilot-instructions.md`:
- Describe typical patterns for Manifest V3 extensions
- Explain Zotero API interaction patterns
- Include context about PubMed page structure for automated detection
- Document common user scenarios that should be suggested
