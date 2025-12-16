# AI Prompt Helper

A Chrome/Firefox browser extension that allows users to save and automatically inject prompts into AI chat platforms. Currently supports **ChatGPT** and **Google Gemini** with an extensible architecture for adding more platforms.

## Features

- 🤖 **Multi-Platform Support**: Works with ChatGPT, Gemini, and easily extensible to other AI platforms
- 💾 **Save and Manage Prompts**: Create, edit, and organize multiple prompts
- 🎯 **Smart Injection Modes**: Configure when each prompt should be injected:
  - **None**: Do not inject
  - **First**: Inject only on the first input in a conversation
  - **Subsequent**: Inject on all inputs after the first
  - **Always**: Inject on every input
- 🔄 **Shared Prompts**: Same prompts work across all supported platforms
- 🌐 **Cross-Browser**: Compatible with Chrome and Firefox
- ⚡ **Automatic Injection**: Detects text input areas and injects prompts seamlessly
- 🏗️ **Extensible Architecture**: Add new AI platforms in ~30 minutes

## Supported Platforms

| Platform | Website | Status |
|----------|---------|--------|
| ChatGPT | https://chatgpt.com | ✅ Supported |
| Google Gemini | https://gemini.google.com | ✅ Supported |
| Claude | https://claude.ai | 🔜 Coming Soon |
| Perplexity | https://perplexity.ai | 🔜 Coming Soon |

## Installation

### For Users

1. Download the latest release from the [Releases](../../releases) page
2. Follow the browser-specific instructions below to load the extension

### For Developers

1. Clone the repository:
```bash
git clone https://github.com/yourusername/gpt-prompt-helper.git
cd gpt-prompt-helper
```

2. Install dependencies:
```bash
npm install
```

3. Build the project:
```bash
npm run build
```

4. Load the extension in your browser (see below)

## Loading the Extension

### Chrome

1. Navigate to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top right)
3. Click "Load unpacked"
4. Select the `dist` folder from this project

### Firefox

1. Navigate to `about:debugging#/runtime/this-firefox`
2. Click "Load Temporary Add-on"
3. Select any file in the `dist` folder (e.g., `manifest.json`)

## Usage

1. **Save Prompts**: Click the extension icon to open the popup and create prompts
2. **Set Injection Mode**: Choose when each prompt should be injected (first/subsequent/always)
3. **Visit AI Platform**: Navigate to ChatGPT or Gemini
4. **Automatic Injection**: Focus on the text input area - enabled prompts will be injected automatically
5. **Conversation Tracking**: The extension tracks conversation state for smart injection

### Example Use Cases

- **System Prompts**: Set personality or behavior guidelines (inject on first input)
- **Context Setting**: Provide background information for every conversation
- **Response Formatting**: Request specific output formats (e.g., "respond in bullet points")
- **Multi-Step Workflows**: Inject different prompts at different stages of a conversation

## Project Structure

```
src/
├── content/
│   ├── content.ts                    # Entry point - platform detection
│   ├── prompt-injector-base.ts       # Core injection logic (platform-agnostic)
│   ├── platform-registry.ts          # Registry for all platform configs
│   ├── platform-detector.ts          # URL-based platform detection
│   ├── injection-handlers/           # DOM manipulation strategies
│   │   ├── injection-handler.interface.ts
│   │   ├── chatgpt-injection-handler.ts  # ChatGPT platform handler
│   │   └── gemini-injection-handler.ts   # Gemini platform handler
│   └── platforms/                    # Platform-specific configurations
│       ├── chatgpt-config.ts
│       └── gemini-config.ts
├── popup/
│   ├── popup.ts                      # Popup UI logic (platform-agnostic)
│   ├── popup.html                    # Popup HTML structure
│   └── popup.css                     # Popup styling
├── shared/
│   └── types.ts                      # TypeScript type definitions
├── assets/
│   ├── manifest.json                 # Extension manifest (v3)
│   └── icon.svg                      # Extension icon
├── dist/                             # Built extension (generated)
├── webpack.config.js                 # Webpack build configuration
└── tsconfig.json                     # TypeScript configuration
```

## Architecture

### Platform Abstraction Pattern

The extension uses a **Registry + Strategy Pattern** for multi-platform support:

1. **Platform Registry** (`platform-registry.ts`) - Central registry of all supported platforms
2. **Platform Detector** (`platform-detector.ts`) - Detects current platform from URL
3. **Injection Handlers** (`injection-handlers/`) - Platform-specific DOM manipulation strategies
4. **Base Injector** (`prompt-injector-base.ts`) - Generic prompt injection logic

### Key Components

#### PromptManager (`src/popup/popup.ts`)
Handles prompt CRUD operations in the extension popup:
- Load/save prompts from `browser.storage.local`
- Render prompt list with injection mode selectors
- Handle user interactions and validation
- Platform-agnostic design

#### PromptInjectorBase (`src/content/prompt-injector-base.ts`)
Core injection logic that works across all platforms:
- Waits for platform-specific textarea elements
- Tracks conversation state (first vs subsequent inputs)
- Delegates DOM manipulation to injection handlers
- Automatically injects enabled prompts based on mode
- Cleans up event listeners when textareas are removed

#### Platform Configs (`src/content/platforms/*.ts`)
Declarative configuration for each platform:
- Platform identification (ID, name, display name)
- URL patterns for detection
- DOM selectors (textarea, new chat button)

#### Injection Handlers (`src/content/injection-handlers/*.ts`)
Strategy pattern for DOM manipulation:
- **ChatGPTInjectionHandler**: Handler for ChatGPT platform (contenteditable elements)
- **GeminiInjectionHandler**: Handler for Gemini platform (textarea elements)
- Interface ensures consistent behavior across platforms

## Development

### Build Scripts

- `npm run build` - Production build with minification
- `npm run dev` - Development build with watch mode
- `npm run clean` - Remove dist folder

### Technology Stack

- **TypeScript** - Type-safe JavaScript with strict mode
- **Webpack 5** - Module bundler
- **webextension-polyfill** - Cross-browser API compatibility
- **Manifest v3** - Latest browser extension standard

### Adding a New Platform

Adding support for a new AI platform is straightforward:

#### Step 1: Create Platform Config

Create `src/content/platforms/yourplatform-config.ts`:

```typescript
import { PlatformConfig } from '@shared/types';

export const yourPlatformConfig: PlatformConfig = {
  id: 'yourplatform',
  name: 'yourplatform',
  displayName: 'Your Platform',
  urlPatterns: ['https://yourplatform.com/*'],
  selectors: {
    textarea: ['#input-box', '.text-input'],  // Fallback selectors
    newChatButton: 'button.new-chat'         // Optional
  }
};
```

#### Step 2: Register Platform

Update `src/content/platform-registry.ts`:

```typescript
import { yourPlatformConfig } from './platforms/yourplatform-config';

constructor() {
  this.platforms = new Map([
    ['chatgpt', chatgptConfig],
    ['gemini', geminiConfig],
    ['yourplatform', yourPlatformConfig]  // Add here
  ]);
}
```

Also update `src/shared/types.ts`:

```typescript
export type PlatformId = 'chatgpt' | 'gemini' | 'yourplatform';
```

#### Step 3: Update Manifest

Update `src/assets/manifest.json`:

```json
{
  "host_permissions": [
    "https://chatgpt.com/*",
    "https://gemini.google.com/*",
    "https://yourplatform.com/*"
  ],
  "content_scripts": [{
    "matches": [
      "https://chatgpt.com/*",
      "https://gemini.google.com/*",
      "https://yourplatform.com/*"
    ],
    "js": ["content.js"],
    "run_at": "document_end"
  }]
}
```

#### Step 4: Build and Test

```bash
npm run build
# Load extension in browser and test on yourplatform.com
```

**Estimated time: ~30 minutes** ⏱️

### Custom Injection Handlers

If the platform requires custom DOM manipulation:

1. Create a new handler implementing `InjectionHandler` interface (e.g., `yourplatform-injection-handler.ts`)
2. Add the new platform ID to `PlatformId` type in `types.ts`
3. Update the `createInjectionHandler()` method in `prompt-injector-base.ts` to instantiate your handler for the new platform

## Type Safety

The project uses TypeScript with strict mode for improved code quality:

- ✅ Strict type checking enabled
- ✅ Type definitions for all browser APIs
- ✅ Custom interfaces for prompts, platforms, and state management
- ✅ Full IDE autocomplete support
- ✅ Zero runtime type errors

## Browser Compatibility

- **Chrome**: Version 88+ (Manifest v3 support)
- **Firefox**: Version 109+ (Manifest v3 support)
- **Edge**: Version 88+ (Chromium-based)

## Roadmap

### v2.1 - Enhanced Features
- [ ] Platform-specific prompt toggle (enable prompt only for specific platforms)
- [ ] Platform detection badge in popup
- [ ] Export/import prompt collections
- [ ] Prompt templates and categories

### v2.2 - Additional Platforms
- [ ] Claude (https://claude.ai)
- [ ] Perplexity (https://perplexity.ai)
- [ ] Custom platform support via user configuration

### v2.3 - Advanced Features
- [ ] Prompt variables and templating
- [ ] Keyboard shortcuts for quick prompt access
- [ ] Prompt analytics (usage statistics)
- [ ] Cloud sync (optional)

## Contributing

Contributions are welcome! Here's how you can help:

1. **Add New Platforms**: Follow the guide above to add support for more AI platforms
2. **Report Bugs**: Open an issue with steps to reproduce
3. **Suggest Features**: Open an issue with your feature request
4. **Submit PRs**: Fork the repo, make changes, and submit a pull request

### Development Guidelines

- Follow existing code style and architecture patterns
- Use TypeScript strict mode
- Write clear commit messages
- Test on both Chrome and Firefox
- Update documentation for new features

## Troubleshooting

### Extension not working on platform

1. Check console for errors: DevTools → Console
2. Verify platform URL matches pattern in manifest
3. Check if textarea selector is correct (inspect DOM)
4. Reload extension after making changes

### Prompts not injecting

1. Open popup and verify prompts exist
2. Check injection mode is set (not "None")
3. Open DevTools Console - look for "AI Prompt Helper" logs
4. Try refreshing the page

### Build errors

1. Delete `node_modules` and `dist` folders
2. Run `npm install` again
3. Run `npm run clean && npm run build`
4. Check TypeScript version compatibility

## Version History

### v2.0.0 - Multi-Platform Support (Current)
- ✨ Added Google Gemini support
- ✨ Extensible platform architecture
- ✨ Migrated to Manifest v3
- ✨ Renamed to "AI Prompt Helper"
- 🏗️ Refactored with SOLID principles
- 📚 Improved documentation

### v1.0.0 - Initial Release
- ✅ ChatGPT support
- ✅ Basic prompt injection modes
- ✅ Popup UI for prompt management

## License

MIT License - see [LICENSE](LICENSE) file for details

## Acknowledgments

- Built with [webextension-polyfill](https://github.com/mozilla/webextension-polyfill) for cross-browser compatibility
- Inspired by the need for efficient prompt management across AI platforms

---

**Made with ❤️ for the AI community**
