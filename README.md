# ChatGPT Prompt Helper

A Chrome/Firefox browser extension that allows users to save and automatically inject prompts into ChatGPT conversations.

## Features

- Save and manage multiple prompts
- Configure injection modes for each prompt:
  - **None**: Do not inject
  - **First**: Inject only on the first input
  - **Subsequent**: Inject on all inputs after the first
  - **Always**: Inject on every input
- Automatic prompt injection into ChatGPT text areas
- Cross-browser support (Chrome & Firefox)

## Project Structure

```
├── src/
│   ├── types.ts       # TypeScript type definitions
│   ├── popup.ts       # Popup interface logic
│   └── content.ts     # Content script for ChatGPT injection
├── dist/              # Built extension (generated)
├── popup.html         # Popup HTML structure
├── popup.css          # Popup styling
├── manifest.json      # Extension manifest
├── webpack.config.js  # Webpack build configuration
└── tsconfig.json      # TypeScript configuration
```

## Development

### Prerequisites

- Node.js (v16 or higher)
- npm

### Setup

1. Install dependencies:
```bash
npm install
```

2. Build the project:
```bash
npm run build
```

3. For development with auto-rebuild:
```bash
npm run dev
```

### Loading the Extension

#### Chrome
1. Navigate to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the `dist` folder

#### Firefox
1. Navigate to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select any file in the `dist` folder

## Build Scripts

- `npm run build` - Production build with minification
- `npm run dev` - Development build with watch mode
- `npm run clean` - Remove dist folder

## Technology Stack

- **TypeScript** - Type-safe JavaScript
- **Webpack** - Module bundler
- **webextension-polyfill** - Cross-browser API compatibility
- **Browser Extension APIs** - Storage and content script injection

## Type Safety

The project uses TypeScript for improved code quality and maintainability:

- Strict type checking enabled
- Type definitions for all browser APIs
- Custom interfaces for prompts and state management
- Full IDE autocomplete support

## Architecture

### PromptManager (`src/popup.ts`)
Handles prompt CRUD operations in the extension popup:
- Load/save prompts from browser.storage.local
- Render prompt list with injection mode selectors
- Handle user interactions and validation

### ChatGPTPromptInjector (`src/content.ts`)
Monitors ChatGPT DOM and injects prompts:
- Waits for ChatGPT textarea elements
- Tracks conversation state (first vs subsequent inputs)
- Automatically injects enabled prompts based on mode
- Cleans up event listeners when textareas are removed

## License

MIT
