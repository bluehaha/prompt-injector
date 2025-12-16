import { PlatformConfig, PlatformId } from '@shared/types';
import { chatgptConfig } from './platforms/chatgpt-config';
import { geminiConfig } from './platforms/gemini-config';

/**
 * Registry for all supported platform configurations
 */
class PlatformRegistry {
  private platforms: Map<PlatformId, PlatformConfig>;

  constructor() {
    this.platforms = new Map([
      ['chatgpt', chatgptConfig],
      ['gemini', geminiConfig]
    ]);
  }

  /**
   * Get platform configuration by ID
   */
  getPlatform(id: PlatformId): PlatformConfig | undefined {
    return this.platforms.get(id);
  }

  /**
   * Get all registered platform configurations
   */
  getAllPlatforms(): PlatformConfig[] {
    return Array.from(this.platforms.values());
  }

  /**
   * Get all URL patterns for manifest configuration
   */
  getUrlPatterns(): string[] {
    return this.getAllPlatforms().flatMap(p => p.urlPatterns);
  }
}

/**
 * Singleton instance of the platform registry
 */
export const platformRegistry = new PlatformRegistry();
