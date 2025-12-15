# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Chrome/Firefox browser extension called "ChatGPT Prompt Helper" that allows users to save and automatically inject prompts into ChatGPT conversations. The extension consists of:

1. **Popup Interface** (`popup.html`, `popup.js`, `popup.css`) - Browser extension popup for managing saved prompts
2. **Content Script** (`content.js`) - Injected script that automatically inserts enabled prompts into ChatGPT text areas
3. **Extension Manifest** (`manifest.json`) - Browser extension configuration

## Architecture

### Core Components

- **PromptManager Class** (`popup.js:1`) - Handles prompt storage, CRUD operations, and UI rendering in the extension popup
- **ChatGPTPromptInjector Class** (`content.js:1`) - Monitors ChatGPT DOM for text input areas and automatically injects enabled prompts

### Data Flow

1. User saves prompts via popup interface using browser.storage.local API
2. Content script loads prompts from storage and listens for changes
3. When user focuses on ChatGPT text areas, enabled prompts are automatically injected
4. DOM observer pattern detects new text areas as ChatGPT UI updates

### Browser Extension Structure

- **Manifest Version**: 2 (legacy format)
- **Permissions**: storage, activeTab, ChatGPT domains
- **Content Script Injection**: Runs on `https://chatgpt.com/*` at document_end
- **Storage**: Uses browser.storage.local for prompt persistence

## Development Commands

This project uses vanilla JavaScript and doesn't have build commands. For development:

- Load extension in Chrome: Developer mode → Load unpacked → Select project directory
- Test changes: Reload extension in Chrome extensions page
- Debug: Use browser DevTools console for content script logs

## Key Technical Details

### DOM Targeting Strategy
The content script (`content.js:131-150`) uses multiple CSS selectors to find ChatGPT text input areas:
- `#prompt-textarea` (primary ChatGPT textarea)
- `div[contenteditable="true"].ProseMirror`
- Various textarea and contenteditable fallbacks

### Cross-Browser Compatibility
Uses browser API polyfill (`content.js:173-175`) to support both Chrome and Firefox extension APIs.
