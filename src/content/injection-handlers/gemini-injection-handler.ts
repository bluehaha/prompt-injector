import { InjectionHandler } from './injection-handler.interface';

/**
 * Injection handler for Gemini platform
 * Handles textarea and div.textarea elements
 */
export class GeminiInjectionHandler implements InjectionHandler {
  inject(element: HTMLElement, text: string): void {
    // For textarea elements, use value property
    if (element instanceof HTMLTextAreaElement) {
      element.value = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      this.setCursorToEnd(element);
    } else {
      // For div.textarea or contenteditable, use textContent
      element.textContent = text;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      requestAnimationFrame(() => {
        this.setCursorToEnd(element);
      });
    }
  }

  isEmpty(element: HTMLElement): boolean {
    const text = element instanceof HTMLTextAreaElement
      ? element.value
      : (element.textContent || '');
    return text.trim() === '';
  }

  setCursorToEnd(element: HTMLElement): void {
    if (element instanceof HTMLTextAreaElement) {
      // For textarea, set selection range
      const length = element.value.length;
      element.setSelectionRange(length, length);
      element.focus();
    } else {
      // For contenteditable, use Range API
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
}
