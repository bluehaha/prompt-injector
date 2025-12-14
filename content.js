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

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func.apply(this, args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    async init() {
        console.log('ChatGPT Prompt Helper: Initializing...');
        await this.loadPrompts();
        this.waitForDOMAndObserve();
        this.setupStorageListener();
        console.log('ChatGPT Prompt Helper: Initialization complete');
    }

    waitForDOMAndObserve() {
        const debouncedCheck = this.debounce(() => {
            const textarea = this.findTextareaAlternatives();
            if (textarea && !this.attachedTextareas.has(textarea)) {
                console.log('ChatGPT Prompt Helper: Found new textarea, attaching...');
                this.attachToTextarea(textarea);
                this.attachedTextareas.add(textarea);
            }

            this.attachedTextareas.forEach(element => {
                if (!document.contains(element)) {
                    console.log('ChatGPT Prompt Helper: Textarea removed from DOM, cleaning up...');
                    if (element.promptHelperCleanup) {
                        element.promptHelperCleanup();
                    }
                    this.attachedTextareas.delete(element);
                }
            });
        }, 250);

        const observer = new MutationObserver(debouncedCheck);

        // Observe more specific container if possible
        const chatContainer = document.querySelector('#__next') || document.body;
        observer.observe(chatContainer, {
            childList: true,
            subtree: true
        });

        this.domObserver = observer;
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

    findTextareaAlternatives() {
        const element = document.querySelector('#prompt-textarea');

        return element && this.isVisibleTextInput(element)
            ? element
            : null;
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
