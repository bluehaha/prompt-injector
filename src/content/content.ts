import browser from 'webextension-polyfill';
import { Prompt, ConversationState, CachedPrompts, ExtendedHTMLElement, StorageData } from '@shared/types';

class ChatGPTPromptInjector {
    private prompts: Prompt[] = [];
    private conversationState: ConversationState = {
        isFirstInput: true,
        conversationId: null
    };
    private attachedTextareas: Set<ExtendedHTMLElement> = new Set();
    private cachedRelevantPrompts: CachedPrompts = { first: [], subsequent: [], always: [] };

    constructor() {
        this.init();
    }

    private async init(): Promise<void> {
        console.log('ChatGPT Prompt Helper: Initializing...');
        await this.loadPrompts();
        await this.attachTextareaListener();
        await this.setupNewChatListener();
        this.setupStorageListener();
        console.log('ChatGPT Prompt Helper: Initialization complete');
    }

    private async waitForElement(
        selector: string,
        maxAttempts: number = 5,
        interval: number = 250
    ): Promise<Element | null> {
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            const element = document.querySelector(selector);
            if (element) {
                console.log(`ChatGPT Prompt Helper: Found element "${selector}"`);
                return element;
            }
            if (attempt < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, interval));
            }
        }
        console.error(`ChatGPT Prompt Helper: Failed to find element "${selector}" after ${maxAttempts} attempts`);
        return null;
    }

    private async attachTextareaListener(): Promise<void> {
        const textarea = await this.waitForElement('#prompt-textarea') as ExtendedHTMLElement | null;

        if (!textarea) {
            console.error('ChatGPT Prompt Helper: ERROR - #prompt-textarea element not found after multiple attempts');
            return;
        }

        if (this.isVisibleTextInput(textarea) && !this.attachedTextareas.has(textarea)) {
            console.log('ChatGPT Prompt Helper: Found textarea, attaching listeners...');
            this.attachToTextarea(textarea);
        }

        this.attachedTextareas.forEach(textarea => {
            if (!document.contains(textarea)) {
                console.log('ChatGPT Prompt Helper: Textarea removed from DOM, cleaning up...');
                if (textarea.promptHelperCleanup) {
                    textarea.promptHelperCleanup();
                }
                this.attachedTextareas.delete(textarea);
            }
        });
    }

    private async setupNewChatListener(): Promise<void> {
        const addNewChatButton = await this.waitForElement('a.hoverable div.min-w-0');

        if (!addNewChatButton) {
            console.error('ChatGPT Prompt Helper: ERROR - a.hoverable element not found after multiple attempts');
            return;
        }

        addNewChatButton.addEventListener('click', () => {
            console.log('ChatGPT Prompt Helper: New chat started, resetting conversation state');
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
        console.log('ChatGPT Prompt Helper: Attached to textarea', textarea);

        const focusHandler = (): void => {
            console.log('ChatGPT Prompt Helper: Focus event triggered');
            this.checkAndInjectPrompts(textarea);
        };

        const keydownHandler = (e: KeyboardEvent): void => {
            if (e.key === 'Enter' && !e.shiftKey) {
                setTimeout(() => {
                    this.conversationState.isFirstInput = false;
                    console.log('ChatGPT Prompt Helper: Input submitted, marking as not first input');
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
        const pElement = textarea.querySelector('p');
        if (pElement) {
            const existingText = pElement.textContent || '';
            if (existingText.trim() === '' || pElement.classList.contains('placeholder')) {
                this.injectEnabledPrompts(textarea);
            }
        }
    }

    private injectEnabledPrompts(textarea: HTMLElement): void {
        const relevantPrompts: Prompt[] = [
            ...this.cachedRelevantPrompts.always,
            ...(this.conversationState.isFirstInput
                ? this.cachedRelevantPrompts.first
                : this.cachedRelevantPrompts.subsequent)
        ];

        console.log('ChatGPT Prompt Helper: Relevant prompts:', relevantPrompts);
        console.log('ChatGPT Prompt Helper: Is first input:', this.conversationState.isFirstInput);

        if (relevantPrompts.length === 0) {
            console.log('ChatGPT Prompt Helper: No relevant prompts found for current state');
            return;
        }

        const promptTexts = relevantPrompts.map(prompt => prompt.text);
        const combinedPrompts = promptTexts.join('\n\n');

        const pElement = textarea.querySelector('p');
        if (pElement) {
            pElement.textContent = combinedPrompts;
            pElement.classList.remove('placeholder');

            textarea.dispatchEvent(new Event('input', { bubbles: true }));

            requestAnimationFrame(() => {
                this.setCursorToEnd(pElement);
            });
        }
    }

    private isVisibleTextInput(element: HTMLElement): boolean {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' &&
               style.visibility !== 'hidden' &&
               element.offsetHeight > 0 &&
               element.offsetWidth > 0;
    }

    private setCursorToEnd(element: HTMLElement): void {
        const range = document.createRange();
        const sel = window.getSelection();

        if (!sel) return;

        range.selectNodeContents(element);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);

        element.focus();
    }
}

console.log('ChatGPT Prompt Helper: Content script loaded');
new ChatGPTPromptInjector();
