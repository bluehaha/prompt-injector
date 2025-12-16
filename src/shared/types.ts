/**
 * Injection mode for prompts
 * - none: Do not inject this prompt
 * - first: Inject only on the first input in a conversation
 * - subsequent: Inject on all inputs after the first
 * - always: Inject on every input (first and subsequent)
 */
export type InjectionMode = 'none' | 'first' | 'subsequent' | 'always';

/**
 * Prompt interface representing a saved prompt
 */
export interface Prompt {
  id: string;
  text: string;
  injectionMode: InjectionMode;
  createdAt: string;
}

/**
 * Storage structure for browser.storage.local
 */
export interface StorageData {
  prompts?: Prompt[];
}

/**
 * Conversation state for tracking input context
 */
export interface ConversationState {
  isFirstInput: boolean;
  conversationId: string | null;
}

/**
 * Cached prompts organized by injection mode
 */
export interface CachedPrompts {
  first: Prompt[];
  subsequent: Prompt[];
  always: Prompt[];
}

/**
 * Extended HTMLElement with cleanup function
 */
export interface ExtendedHTMLElement extends HTMLElement {
  promptHelperCleanup?: () => void;
}

/**
 * Platform ID for supported AI platforms
 */
export type PlatformId = 'chatgpt' | 'gemini';

/**
 * Platform-specific DOM selectors
 */
export interface PlatformSelectors {
  textarea: string[];           // Multiple selectors as fallbacks
  newChatButton?: string;       // Optional: not all platforms have this
}

/**
 * Platform configuration for multi-platform support
 */
export interface PlatformConfig {
  id: PlatformId;
  name: string;
  displayName: string;
  urlPatterns: string[];
  selectors: PlatformSelectors;
}
