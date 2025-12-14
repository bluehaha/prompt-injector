class PromptManager {
    constructor() {
        this.prompts = [];
        this.init();
    }

    async init() {
        await this.loadPrompts();
        this.setupEventListeners();
        this.renderPrompts();
    }

    async loadPrompts() {
        try {
            const result = await browser.storage.local.get(['prompts']);
            this.prompts = result.prompts || [];
        } catch (error) {
            console.error('Error loading prompts:', error);
            this.prompts = [];
        }
    }

    async savePrompts() {
        try {
            await browser.storage.local.set({ prompts: this.prompts });
        } catch (error) {
            console.error('Error saving prompts:', error);
        }
    }

    setupEventListeners() {
        const saveButton = document.getElementById('saveButton');
        const promptInput = document.getElementById('promptInput');
        const promptList = document.getElementById('promptList');

        saveButton.addEventListener('click', () => this.savePrompt());
        promptInput.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.savePrompt();
            }
        });

        // Set up delegated event listeners once
        promptList.addEventListener('change', async (e) => {
            if (e.target.classList.contains('injection-mode-select')) {
                try {
                    await this.updatePromptMode(e.target.dataset.id, e.target.value);
                } catch (error) {
                    console.error('Failed to update prompt mode:', error);
                    alert('Failed to update prompt mode');
                }
            }
        });

        promptList.addEventListener('click', async (e) => {
            if (e.target.classList.contains('delete-button')) {
                if (confirm('Are you sure you want to delete this prompt?')) {
                    try {
                        await this.deletePrompt(e.target.dataset.id);
                    } catch (error) {
                        console.error('Failed to delete prompt:', error);
                        alert('Failed to delete prompt');
                    }
                }
            }
        });
    }

    async savePrompt() {
        const promptInput = document.getElementById('promptInput');
        const promptText = promptInput.value.trim();

        const MAX_PROMPT_LENGTH = 10000;
        const MAX_PROMPTS = 100;

        if (!promptText) {
            alert('Please enter a prompt');
            return;
        }

        if (promptText.length > MAX_PROMPT_LENGTH) {
            alert(`Prompt too long (max ${MAX_PROMPT_LENGTH} characters)`);
            return;
        }

        if (this.prompts.length >= MAX_PROMPTS) {
            alert(`Maximum ${MAX_PROMPTS} prompts reached`);
            return;
        }

        const newPrompt = {
            id: crypto.randomUUID(),
            text: promptText,
            injectionMode: 'none', // 'none', 'first', 'subsequent', 'always'
            createdAt: new Date().toISOString()
        };

        this.prompts.push(newPrompt);
        await this.savePrompts();
        promptInput.value = '';
        this.renderPrompts();
    }

    async deletePrompt(id) {
        this.prompts = this.prompts.filter(prompt => prompt.id !== id);
        await this.savePrompts();
        this.renderPrompts();
    }

    async updatePromptMode(id, mode) {
        const prompt = this.prompts.find(p => p.id === id);
        if (prompt) {
            prompt.injectionMode = mode;
            await this.savePrompts();
        }
    }

    renderPrompts() {
        const promptList = document.getElementById('promptList');

        if (this.prompts.length === 0) {
            promptList.innerHTML = '<div class="no-prompts">No saved prompts yet</div>';
            return;
        }

        promptList.innerHTML = this.prompts.map(prompt => `
            <div class="prompt-item">
                <select class="injection-mode-select" data-id="${prompt.id}">
                    <option value="none" ${prompt.injectionMode === 'none' ? 'selected' : ''}>不注入</option>
                    <option value="first" ${prompt.injectionMode === 'first' ? 'selected' : ''}>首次注入</option>
                    <option value="subsequent" ${prompt.injectionMode === 'subsequent' ? 'selected' : ''}>後需注入</option>
                    <option value="always" ${prompt.injectionMode === 'always' ? 'selected' : ''}>永久注入</option>
                </select>
                <div class="prompt-content">${this.escapeHtml(prompt.text).replace(/\n/g, '<br>')}</div>
                <div class="prompt-actions">
                    <button class="delete-button" data-id="${prompt.id}">Delete</button>
                </div>
            </div>
        `).join('');
    }

    escapeHtml(text) {
        const escapeMap = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };
        return text.replace(/[&<>"']/g, char => escapeMap[char]);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PromptManager();
});
