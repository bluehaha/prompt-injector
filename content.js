class ChatGPTPromptInjector {
    constructor() {
        this.prompts = [];
        this.conversationState = {
            isFirstInput: true,
            conversationId: null
        };
        this.attachedTextareas = new Set();
        this.cachedRelevantPrompts = { first: [], subsequent: [], always: [] };
        this.init();
    }

    async init() {
        console.log('ChatGPT Prompt Helper: Initializing...');
        await this.loadPrompts();
        await this.attachTextareaListener();
        await this.setupNewChatListener();
        this.setupStorageListener();
        console.log('ChatGPT Prompt Helper: Initialization complete');
    }

    async waitForElement(selector, maxAttempts = 5, interval = 250) {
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

    async attachTextareaListener() {
        let textarea = await this.waitForElement('#prompt-textarea');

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

    async setupNewChatListener() {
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

    async loadPrompts() {
        try {
            const result = await browser.storage.local.get(['prompts']);
            this.prompts = result.prompts || [];
            this.updateCachedPrompts();
            console.log(this.prompts);
        } catch (error) {
            console.error('Error loading prompts:', error);
            this.prompts = [];
        }
    }

    updateCachedPrompts() {
        this.cachedRelevantPrompts = {
            first: this.prompts.filter(p => p.injectionMode === 'first'),
            subsequent: this.prompts.filter(p => p.injectionMode === 'subsequent'),
            always: this.prompts.filter(p => p.injectionMode === 'always')
        };
    }

    setupStorageListener() {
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


    attachToTextarea(textarea) {
        console.log('ChatGPT Prompt Helper: Attached to textarea', textarea);

        const focusHandler = () => {
            console.log('ChatGPT Prompt Helper: Focus event triggered');
            this.checkAndInjectPrompts(textarea);
        };

        const keydownHandler = (e) => {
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

        textarea.promptHelperCleanup = () => {
            console.log('trigger cleanup for textarea', textarea);
            textarea.removeEventListener('focus', focusHandler);
            textarea.removeEventListener('keydown', keydownHandler);
        };
    }

    checkAndInjectPrompts(textarea) {
        const pElement = textarea.querySelector('p');
        if (pElement) {
            const existingText = pElement.textContent || '';
            if (existingText.trim() === '' || pElement.classList.contains('placeholder')) {
                this.injectEnabledPrompts(textarea);
            }
        }
    }

    injectEnabledPrompts(textarea) {
        const relevantPrompts = [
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

    isVisibleTextInput(element) {
        const style = window.getComputedStyle(element);
        return style.display !== 'none' &&
               style.visibility !== 'hidden' &&
               element.offsetHeight > 0 &&
               element.offsetWidth > 0;
    }

    setCursorToEnd(element) {
        const range = document.createRange();
        const sel = window.getSelection();

        range.selectNodeContents(element);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);

        element.focus();
    }
}

if (typeof browser === 'undefined') {
    window.browser = chrome;
}

console.log('ChatGPT Prompt Helper: Content script loaded');
new ChatGPTPromptInjector();
