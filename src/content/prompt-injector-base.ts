import browser from 'webextension-polyfill';
import { Prompt, ConversationState, CachedPrompts, ExtendedHTMLElement, StorageData, PlatformConfig } from '@shared/types';
import { InjectionHandler } from './injection-handlers/injection-handler.interface';
import { ChatGPTInjectionHandler } from './injection-handlers/chatgpt-injection-handler';
import { GeminiInjectionHandler } from './injection-handlers/gemini-injection-handler';

/**
 * Base class for platform-agnostic prompt injection
 */
export class PromptInjectorBase {
    protected prompts: Prompt[] = [];
    protected conversationState: ConversationState = {
        isFirstInput: true,
        conversationId: null
    };
    protected attachedTextareas: Set<ExtendedHTMLElement> = new Set();
    protected cachedRelevantPrompts: CachedPrompts = { first: [], subsequent: [], always: [] };
    protected platform: PlatformConfig;
    protected injectionHandler: InjectionHandler;

    constructor(platform: PlatformConfig) {
        this.platform = platform;
        this.injectionHandler = this.createInjectionHandler();
        this.init();
    }

    /**
     * Create appropriate injection handler based on platform ID
     */
    private createInjectionHandler(): InjectionHandler {
        switch (this.platform.id) {
            case 'chatgpt':
                return new ChatGPTInjectionHandler();
            case 'gemini':
                return new GeminiInjectionHandler();
            default:
                throw new Error(`Unknown platform: ${this.platform.id}`);
        }
    }

    private async init(): Promise<void> {
        console.log(`AI Prompt Helper (${this.platform.displayName}): Initializing...`);
        await this.loadPrompts();
        await this.attachTextareaListener();

        // Only setup new chat listener if platform has this feature
        if (this.platform.selectors.newChatButton) {
            await this.setupNewChatListener();
        }

        this.setupStorageListener();
        console.log(`AI Prompt Helper (${this.platform.displayName}): Initialization complete`);
    }

    private async waitForElement(
        selector: string,
        maxAttempts: number = 5,
        interval: number = 250
    ): Promise<Element | null> {
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            const element = document.querySelector(selector);
            if (element) {
                console.log(`AI Prompt Helper (${this.platform.displayName}): Found element "${selector}"`);
                return element;
            }
            if (attempt < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, interval));
            }
        }
        console.error(`AI Prompt Helper (${this.platform.displayName}): Failed to find element "${selector}" after ${maxAttempts} attempts`);
        return null;
    }

    private async attachTextareaListener(): Promise<void> {
        // Try all textarea selectors in order until one is found
        let textarea: ExtendedHTMLElement | null = null;

        for (const selector of this.platform.selectors.textarea) {
            textarea = await this.waitForElement(selector) as ExtendedHTMLElement | null;
            if (textarea) break;
        }

        if (!textarea) {
            console.error(`AI Prompt Helper (${this.platform.displayName}): ERROR - textarea element not found after multiple attempts`);
            return;
        }

        if (this.isVisibleTextInput(textarea) && !this.attachedTextareas.has(textarea)) {
            console.log(`AI Prompt Helper (${this.platform.displayName}): Found textarea, attaching listeners...`);
            this.attachToTextarea(textarea);
        }

        // Cleanup removed textareas
        this.attachedTextareas.forEach(textarea => {
            if (!document.contains(textarea)) {
                console.log(`AI Prompt Helper (${this.platform.displayName}): Textarea removed from DOM, cleaning up...`);
                if (textarea.promptHelperCleanup) {
                    textarea.promptHelperCleanup();
                }
                this.attachedTextareas.delete(textarea);
            }
        });
    }

    private async setupNewChatListener(): Promise<void> {
        if (!this.platform.selectors.newChatButton) return;

        const addNewChatButton = await this.waitForElement(this.platform.selectors.newChatButton);

        if (!addNewChatButton) {
            console.error(`AI Prompt Helper (${this.platform.displayName}): ERROR - new chat button not found after multiple attempts`);
            return;
        }

        addNewChatButton.addEventListener('click', () => {
            console.log(`AI Prompt Helper (${this.platform.displayName}): New chat started, resetting conversation state`);
            setTimeout(() => this.attachTextareaListener(), 1000);
        });
    }

    private async loadPrompts(): Promise<void> {
        try {
            const result = await browser.storage.local.get(['prompts']) as StorageData;
            this.prompts = result.prompts || [];
            this.updateCachedPrompts();
            console.log(this.prompts);
        } catch (error) {
            console.error('Error loading prompts:', error);
            this.prompts = [];
        }
    }

    private updateCachedPrompts(): void {
        this.cachedRelevantPrompts = {
            first: this.prompts.filter(p => p.injectionMode === 'first'),
            subsequent: this.prompts.filter(p => p.injectionMode === 'subsequent'),
            always: this.prompts.filter(p => p.injectionMode === 'always')
        };
    }

    private setupStorageListener(): void {
        browser.storage.onChanged.addListener((changes, namespace) => {
            try {
                if (namespace === 'local' && changes.prompts) {
                    this.prompts = changes.prompts.newValue || [];
                    this.updateCachedPrompts();
                }
            } catch (error) {
                console.error('Error handling storage change:', error);
            }
        });
    }

    private attachToTextarea(textarea: ExtendedHTMLElement): void {
        console.log(`AI Prompt Helper (${this.platform.displayName}): Attached to textarea`, textarea);

        const focusHandler = (): void => {
            console.log(`AI Prompt Helper (${this.platform.displayName}): Focus event triggered`);
            this.checkAndInjectPrompts(textarea);
        };

        const keydownHandler = (e: KeyboardEvent): void => {
            if (e.key === 'Enter' && !e.shiftKey) {
                setTimeout(() => {
                    this.conversationState.isFirstInput = false;
                    console.log(`AI Prompt Helper (${this.platform.displayName}): Input submitted, marking as not first input`);
                }, 100);
            }
        };

        this.attachedTextareas.add(textarea);
        textarea.addEventListener('focus', focusHandler);
        textarea.addEventListener('keydown', keydownHandler);

        textarea.promptHelperCleanup = (): void => {
            console.log('trigger cleanup for textarea', textarea);
            textarea.removeEventListener('focus', focusHandler);
            textarea.removeEventListener('keydown', keydownHandler);
        };
    }

    private checkAndInjectPrompts(textarea: HTMLElement): void {
        if (this.injectionHandler.isEmpty(textarea)) {
            this.injectEnabledPrompts(textarea);
        }
    }

    private injectEnabledPrompts(textarea: HTMLElement): void {
        const relevantPrompts: Prompt[] = [
            ...this.cachedRelevantPrompts.always,
            ...(this.conversationState.isFirstInput
                ? this.cachedRelevantPrompts.first
                : this.cachedRelevantPrompts.subsequent)
        ];

        console.log(`AI Prompt Helper (${this.platform.displayName}): Relevant prompts:`, relevantPrompts);
        console.log(`AI Prompt Helper (${this.platform.displayName}): Is first input:`, this.conversationState.isFirstInput);

        if (relevantPrompts.length === 0) {
            console.log(`AI Prompt Helper (${this.platform.displayName}): No relevant prompts found for current state`);
            return;
        }

        const promptTexts = relevantPrompts.map(prompt => prompt.text);
        const combinedPrompts = promptTexts.join('\n\n');

        this.injectionHandler.inject(textarea, combinedPrompts);
    }

    private isVisibleTextInput(element: HTMLElement): boolean {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' &&
               style.visibility !== 'hidden' &&
               element.offsetHeight > 0 &&
               element.offsetWidth > 0;
    }
}
