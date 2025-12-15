import browser from 'webextension-polyfill';
import { Prompt, InjectionMode, StorageData } from '@shared/types';

class PromptManager {
    private prompts: Prompt[] = [];

    constructor() {
        this.init();
    }

    private async init(): Promise<void> {
        await this.loadPrompts();
        this.setupEventListeners();
        this.renderPrompts();
    }

    private async loadPrompts(): Promise<void> {
        try {
            const result = await browser.storage.local.get(['prompts']) as StorageData;
            this.prompts = result.prompts || [];
        } catch (error) {
            console.error('Error loading prompts:', error);
            this.prompts = [];
        }
    }

    private async savePrompts(): Promise<void> {
        try {
            await browser.storage.local.set({ prompts: this.prompts });
        } catch (error) {
            console.error('Error saving prompts:', error);
        }
    }

    private setupEventListeners(): void {
        const saveButton = document.getElementById('saveButton') as HTMLButtonElement;
        const promptInput = document.getElementById('promptInput') as HTMLTextAreaElement;
        const promptList = document.getElementById('promptList') as HTMLDivElement;

        if (!saveButton || !promptInput || !promptList) {
            console.error('Required DOM elements not found');
            return;
        }

        saveButton.addEventListener('click', () => this.savePrompt());
        promptInput.addEventListener('keydown', (e: KeyboardEvent) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.savePrompt();
            }
        });

        // Set up delegated event listeners once
        promptList.addEventListener('change', async (e: Event) => {
            const target = e.target as HTMLSelectElement;
            if (target.classList.contains('injection-mode-select')) {
                try {
                    const mode = target.value as InjectionMode;
                    await this.updatePromptMode(target.dataset.id!, mode);
                } catch (error) {
                    console.error('Failed to update prompt mode:', error);
                    alert('Failed to update prompt mode');
                }
            }
        });

        promptList.addEventListener('click', async (e: Event) => {
            const target = e.target as HTMLButtonElement;
            if (target.classList.contains('delete-button')) {
                if (confirm('Are you sure you want to delete this prompt?')) {
                    try {
                        await this.deletePrompt(target.dataset.id!);
                    } catch (error) {
                        console.error('Failed to delete prompt:', error);
                        alert('Failed to delete prompt');
                    }
                }
            }
        });
    }

    private async savePrompt(): Promise<void> {
        const promptInput = document.getElementById('promptInput') as HTMLTextAreaElement;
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

        const newPrompt: Prompt = {
            id: crypto.randomUUID(),
            text: promptText,
            injectionMode: 'none',
            createdAt: new Date().toISOString()
        };

        this.prompts.push(newPrompt);
        await this.savePrompts();
        promptInput.value = '';
        this.renderPrompts();
    }

    private async deletePrompt(id: string): Promise<void> {
        this.prompts = this.prompts.filter(prompt => prompt.id !== id);
        await this.savePrompts();
        this.renderPrompts();
    }

    private async updatePromptMode(id: string, mode: InjectionMode): Promise<void> {
        const prompt = this.prompts.find(p => p.id === id);
        if (prompt) {
            prompt.injectionMode = mode;
            await this.savePrompts();
        }
    }

    private renderPrompts(): void {
        const promptList = document.getElementById('promptList') as HTMLDivElement;

        if (!promptList) {
            console.error('Prompt list element not found');
            return;
        }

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

    private escapeHtml(text: string): string {
        const escapeMap: Record<string, string> = {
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
