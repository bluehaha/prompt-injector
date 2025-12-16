import { PlatformConfig } from '@shared/types';

/**
 * Platform configuration for Google Gemini
 */
export const geminiConfig: PlatformConfig = {
  id: 'gemini',
  name: 'gemini',
  displayName: 'Google Gemini',
  urlPatterns: ['https://gemini.google.com/*'],
  selectors: {
    textarea: ['div.textarea', 'textarea'],  // Fallback to standard textarea
    newChatButton: 'button.mat-ripple'
  }
};
