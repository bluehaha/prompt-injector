import { InjectionHandler } from './injection-handler.interface';

/**
 * Injection handler for ChatGPT platform
 * Handles contenteditable elements with nested <p> tags
 */
export class ChatGPTInjectionHandler implements InjectionHandler {
  inject(element: HTMLElement, text: string): void {
    const pElement = element.querySelector('p');
    if (pElement) {
      pElement.textContent = text;
      pElement.classList.remove('placeholder');

      // Trigger input event to notify the platform of the change
      element.dispatchEvent(new Event('input', { bubbles: true }));

      // Position cursor at end after injection
      requestAnimationFrame(() => {
        this.setCursorToEnd(pElement);
      });
    }
  }

  isEmpty(element: HTMLElement): boolean {
    const pElement = element.querySelector('p');
    if (!pElement) return true;

    const existingText = pElement.textContent || '';
    return existingText.trim() === '' || pElement.classList.contains('placeholder');
  }

  setCursorToEnd(element: HTMLElement): void {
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
