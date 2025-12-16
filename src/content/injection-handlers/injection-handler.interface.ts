/**
 * Interface for platform-specific DOM injection strategies
 */
export interface InjectionHandler {
  /**
   * Inject text into the target element
   */
  inject(element: HTMLElement, text: string): void;

  /**
   * Check if the element is empty or contains only placeholder
   */
  isEmpty(element: HTMLElement): boolean;

  /**
   * Position cursor at the end of the text
   */
  setCursorToEnd(element: HTMLElement): void;
}
