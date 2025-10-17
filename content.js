class ChatGPTPromptInjector {
    constructor() {
        this.prompts = [];
        this.conversationState = {
            isFirstInput: true,
            conversationId: null
        };
        this.init();
    }

    async init() {
        console.log('ChatGPT Prompt Helper: Initializing...');
        await this.loadPrompts();
        this.waitForDOMAndObserve();
        this.setupStorageListener();
        this.detectConversationChanges();
        console.log('ChatGPT Prompt Helper: Initialization complete');
    }

    waitForDOMAndObserve() {
        this.attachedTextareas = new Set();

        const observer = new MutationObserver((mutations) => {
            const textarea = this.findTextareaAlternatives();
            if (textarea && !this.attachedTextareas.has(textarea)) {
                console.log('ChatGPT Prompt Helper: Found new textarea, attaching...');
                this.attachToTextarea(textarea);
                this.attachedTextareas.add(textarea);
            }

            this.attachedTextareas.forEach(element => {
                if (!document.contains(element)) {
                    console.log('ChatGPT Prompt Helper: Textarea removed from DOM, cleaning up...');
                    this.attachedTextareas.delete(element);
                }
            });
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        this.domObserver = observer;
    }

    async loadPrompts() {
        try {
            const result = await browser.storage.local.get(['prompts']);
            this.prompts = result.prompts || [];
            console.log(this.prompts);
        } catch (error) {
            console.error('Error loading prompts:', error);
            this.prompts = [];
        }
    }

    setupStorageListener() {
        browser.storage.onChanged.addListener((changes, namespace) => {
            if (namespace === 'local' && changes.prompts) {
                this.prompts = changes.prompts.newValue || [];
            }
        });
    }

    detectConversationChanges() {
        const currentUrl = window.location.href;
        const urlParts = currentUrl.split('/');
        const currentConversationId = urlParts[urlParts.length - 1];

        if (this.conversationState.conversationId !== currentConversationId) {
            this.conversationState.conversationId = currentConversationId;
            this.conversationState.isFirstInput = true;
            console.log('ChatGPT Prompt Helper: New conversation detected, resetting state');
        }

        // Monitor URL changes for conversation switches
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = (...args) => {
            originalPushState.apply(history, args);
            setTimeout(() => this.detectConversationChanges(), 100);
        };

        history.replaceState = (...args) => {
            originalReplaceState.apply(history, args);
            setTimeout(() => this.detectConversationChanges(), 100);
        };

        window.addEventListener('popstate', () => {
            setTimeout(() => this.detectConversationChanges(), 100);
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
                // User is submitting input, mark as no longer first input
                setTimeout(() => {
                    this.conversationState.isFirstInput = false;
                    console.log('ChatGPT Prompt Helper: Input submitted, marking as not first input');
                }, 100);
            }
        };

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
        const relevantPrompts = this.prompts.filter(prompt => {
            if (prompt.injectionMode === 'none') return false;
            if (prompt.injectionMode === 'first' && this.conversationState.isFirstInput) return true;
            if (prompt.injectionMode === 'subsequent' && !this.conversationState.isFirstInput) return true;
            if (prompt.injectionMode === 'always') return true;
            return false;
        });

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
            pElement.innerHTML = combinedPrompts.replace(/\n/g, '<br>');
            pElement.classList.remove('placeholder');

            textarea.dispatchEvent(new Event('input', { bubbles: true }));

            setTimeout(() => {
                this.setCursorToEnd(pElement);
            }, 10);
        }
    }

    findTextareaAlternatives() {
        const selectors = [
            '#prompt-textarea',
        ];

        for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element && this.isVisibleTextInput(element)) {
                return element;
            }
        }

        return null;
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
