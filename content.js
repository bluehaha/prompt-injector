class ChatGPTPromptInjector {
    constructor() {
        this.prompts = [];
        this.init();
    }

    async init() {
        console.log('ChatGPT Prompt Helper: Initializing...');
        await this.loadPrompts();
        this.waitForDOMAndObserve();
        this.setupStorageListener();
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


    attachToTextarea(textarea) {
        console.log('ChatGPT Prompt Helper: Attached to textarea', textarea);

        const focusHandler = () => {
            console.log('ChatGPT Prompt Helper: Focus event triggered');
            this.checkAndInjectPrompts(textarea);
        };

        textarea.addEventListener('focus', focusHandler);
        
        textarea.promptHelperCleanup = () => {
            textarea.removeEventListener('focus', focusHandler);
        };
    }

    checkAndInjectPrompts(textarea) {
        if (textarea.id === 'prompt-textarea') {
            const pElement = textarea.querySelector('p');
            if (pElement) {
                const existingText = pElement.textContent || '';
                if (existingText.trim() === '' || pElement.classList.contains('placeholder')) {
                    this.injectEnabledPrompts(textarea);
                }
            }
        } else {
            const existingValue = textarea.value || '';
            if (existingValue.trim() === '') {
                this.injectEnabledPrompts(textarea);
            }
        }
    }

    injectEnabledPrompts(textarea) {
        const enabledPrompts = this.prompts.filter(prompt => prompt.enabled);
        console.log('ChatGPT Prompt Helper: Enabled prompts:', enabledPrompts);

        if (enabledPrompts.length === 0) {
            console.log('ChatGPT Prompt Helper: No enabled prompts found');
            return;
        }

        const promptTexts = enabledPrompts.map(prompt => prompt.text);
        const combinedPrompts = promptTexts.join('\n\n');

        if (textarea.id === 'prompt-textarea') {
            const pElement = textarea.querySelector('p');
            if (pElement) {
                pElement.innerHTML = combinedPrompts;
                pElement.classList.remove('placeholder');
                
                textarea.dispatchEvent(new Event('input', { bubbles: true }));
                
                setTimeout(() => {
                    this.setCursorToEnd(pElement);
                }, 10);
            }
        } else {
            textarea.value = combinedPrompts;
            textarea.dispatchEvent(new Event('input', { bubbles: true }));
            textarea.style.height = 'auto';
            textarea.style.height = textarea.scrollHeight + 'px';
            
            setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = textarea.value.length;
                textarea.focus();
            }, 10);
        }
    }

    findTextareaAlternatives() {
        const selectors = [
            '#prompt-textarea',
            'div[contenteditable="true"].ProseMirror',
            'textarea[data-id="root"]',
            'textarea[placeholder*="message"]',
            'textarea[placeholder*="Message"]',
            'div[contenteditable="true"]',
            'textarea:not([readonly]):not([disabled])'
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
