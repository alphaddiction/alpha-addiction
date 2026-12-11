import { serviceRegistry } from '../../../../genesis-core/service-registry';

export class GoogleAuthentication {
  private static cachedKey: string | null = null;

  public static getApiKey(): string {
    // 1. Intentar leer de ConfigManager
    try {
      const configManager = serviceRegistry.get<any>('core:config-manager');
      if (configManager) {
        const apiKey = configManager.get('apiKey') || configManager.get('ai_api_key');
        if (apiKey) return apiKey;
      }
    } catch (e) {
      // ConfigManager no listo o no registrado
    }

    // 2. Fallback físico a AppData en Windows/MacOS/Linux (útil para tests e integración de terminal)
    try {
      const appData = process.env.APPDATA || (process.platform === 'darwin' ? (process.env.HOME + '/Library/Application Support') : (process.env.HOME + '/.config'));
      const fs = require('fs');
      const path = require('path');
      const configPath = path.join(appData, 'alpha-addiction', 'config.json');
      if (fs.existsSync(configPath)) {
        const content = fs.readFileSync(configPath, 'utf8');
        const parsed = JSON.parse(content || '{}');
        const key = parsed.apiKey || parsed.ai_api_key;
        if (key) return key;
      }
    } catch (e) {
      // Fallar silenciosamente y caer a variables de entorno
    }

    // 3. Fallback a variables de entorno
    const envKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    return envKey;
  }

  /**
   * Retorna una versión enmascarada para logs de desarrollo, protegiendo la clave real.
   */
  public static getMaskedKey(): string {
    const key = this.getApiKey();
    if (!key) return '[NOT_CONFIGURED]';
    if (key.length <= 8) return '****';
    return `${key.slice(0, 4)}...${key.slice(-4)}`;
  }
}
