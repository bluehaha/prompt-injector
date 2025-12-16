import { PlatformDetector } from './platform-detector';
import { PromptInjectorBase } from './prompt-injector-base';

console.log('AI Prompt Helper: Content script loaded');

// Detect platform from current URL
const platform = PlatformDetector.detectPlatform();

if (!platform) {
  console.warn('AI Prompt Helper: Unknown platform, extension will not activate');
} else {
  console.log(`AI Prompt Helper: Detected platform: ${platform.displayName}`);
  new PromptInjectorBase(platform);
}
