import { PlatformConfig } from '@shared/types';
import { platformRegistry } from './platform-registry';

/**
 * Detects the current platform based on URL
 */
export class PlatformDetector {
  /**
   * Detect platform from URL (defaults to current window location)
   */
  static detectPlatform(url: string = window.location.href): PlatformConfig | null {
    const allPlatforms = platformRegistry.getAllPlatforms();

    for (const platform of allPlatforms) {
      for (const pattern of platform.urlPatterns) {
        if (this.matchesPattern(url, pattern)) {
          return platform;
        }
      }
    }

    return null;
  }

  /**
   * Check if URL matches a manifest pattern
   * Converts manifest pattern (https://example.com/*) to regex
   */
  private static matchesPattern(url: string, pattern: string): boolean {
    const regexPattern = pattern
      .replace(/\./g, '\\.')  // Escape dots
      .replace(/\*/g, '.*');  // Replace * with .*

    return new RegExp(`^${regexPattern}$`).test(url);
  }
}
