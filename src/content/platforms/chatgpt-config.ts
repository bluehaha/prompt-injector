import { PlatformConfig } from '@shared/types';

/**
 * Platform configuration for ChatGPT
 */
export const chatgptConfig: PlatformConfig = {
  id: 'chatgpt',
  name: 'chatgpt',
  displayName: 'ChatGPT',
  urlPatterns: ['https://chatgpt.com/*'],
  selectors: {
    textarea: ['#prompt-textarea'],
    newChatButton: 'a.hoverable div.min-w-0'
  }
};
